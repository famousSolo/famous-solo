-- 대화(채팅): 대화방 정보 함수, 비밀 오너먼트 단계적 공개, 신고·차단
--
-- 규칙
--  1. 대화방 정보(상대 닉네임, 키워드, 상대가 숲에 건 글)는 당사자만, 숲이 닫혀도 볼 수 있다.
--  2. 상대의 비밀 오너먼트는 대화 메시지 수(양쪽 합) secret_unlock_every()마디마다 하나씩, 작성 순서대로 열린다.
--     잠긴 비밀 오너먼트의 내용은 DB 밖으로 나가지 않는다.
--  3. 둘 중 한 명이라도 차단하면 양쪽 모두 대화 목록에서 그 방이 사라지고 메시지를 보낼 수 없다.
--  4. 신고는 쓰기만 가능하다. 운영자가 대시보드에서 확인한다.

-- 비밀 오너먼트 공개 간격 (src/app/chat/data.ts 화면 문구와 함께 바꿀 것)
create function public.secret_unlock_every() returns integer
  language sql immutable set search_path = '' as $$ select 10 $$;

-- ─── 차단 · 신고 ───
create table public.blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  reported_id uuid not null references auth.users (id) on delete cascade,
  match_id uuid references public.matches (id) on delete set null,
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_id)
);

create index reports_reported_id_idx on public.reports (reported_id);

alter table public.blocks enable row level security;
alter table public.reports enable row level security;

grant select, insert, delete on public.blocks to authenticated;
grant insert on public.reports to authenticated;

create policy "blocks self read" on public.blocks for select
  to authenticated using (blocker_id = (select auth.uid()));
create policy "blocks self create" on public.blocks for insert
  to authenticated with check (blocker_id = (select auth.uid()));
create policy "blocks self delete" on public.blocks for delete
  to authenticated using (blocker_id = (select auth.uid()));

create policy "reports self create" on public.reports for insert
  to authenticated with check (reporter_id = (select auth.uid()));

create function private.is_blocked_between(p_a uuid, p_b uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
    select exists (
      select 1 from public.blocks
      where (blocker_id = p_a and blocked_id = p_b) or (blocker_id = p_b and blocked_id = p_a)
    )
  $$;

create function private.match_has_block(p_match_id uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
    select coalesce(
      (select private.is_blocked_between(user_a, user_b) from public.matches where id = p_match_id),
      false
    )
  $$;

-- 차단된 대화방에는 보낼 수 없다
alter policy "messages member send" on public.messages
  with check (
    sender_id = (select auth.uid())
    and private.is_match_member(match_id)
    and not private.match_has_block(match_id)
  );

-- 차단된 대화방의 메시지는 읽을 수 없다 (실시간 수신 포함)
alter policy "messages member read" on public.messages
  using (private.is_match_member(match_id) and not private.match_has_block(match_id));

-- ─── 대화 목록 ───
create function public.my_rooms()
  returns table (match_id uuid, partner_id uuid, partner_nickname text, last_body text, last_at timestamptz)
  language sql stable security definer set search_path = '' as $$
    select
      m.id,
      p.id,
      p.nickname,
      last.body,
      coalesce(last.created_at, m.created_at)
    from public.matches m
    join public.profiles p
      on p.id = case when m.user_a = (select auth.uid()) then m.user_b else m.user_a end
    left join lateral (
      select body, created_at from public.messages
      where messages.match_id = m.id
      order by created_at desc, id desc
      limit 1
    ) last on true
    where (select auth.uid()) in (m.user_a, m.user_b)
      and not private.is_blocked_between(m.user_a, m.user_b)
    order by coalesce(last.created_at, m.created_at) desc
  $$;

-- ─── 대화방 정보 ───
-- 당사자가 아니거나 차단된 방이면 null.
create function public.get_match_room(p_match_id uuid) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_match public.matches;
  v_partner uuid;
  v_tree uuid;
  v_every integer := public.secret_unlock_every();
  v_messages integer;
  v_secret_total integer;
  v_unlocked integer;
begin
  select * into v_match from public.matches
  where id = p_match_id and v_me in (user_a, user_b);
  if not found or private.is_blocked_between(v_match.user_a, v_match.user_b) then
    return null;
  end if;

  v_partner := case when v_match.user_a = v_me then v_match.user_b else v_match.user_a end;
  select id into v_tree from public.trees where owner_id = v_partner;

  select count(*) into v_messages from public.messages where match_id = p_match_id;
  select count(*) into v_secret_total from public.ornaments
  where tree_id = v_tree and is_secret and moderation_status = 'approved';
  v_unlocked := least(v_secret_total, v_messages / v_every);

  return jsonb_build_object(
    'partner', jsonb_build_object(
      'id', v_partner,
      'nickname', (select nickname from public.profiles where id = v_partner),
      'keywords', coalesce((select to_jsonb(keywords) from public.planted_trees where tree_id = v_tree), '[]'::jsonb)
    ),
    -- 상대가 숲에 걸었던 글
    'ornaments', coalesce((
      select jsonb_agg(jsonb_build_object('question_key', o.question_key, 'answer', o.answer) order by o.created_at)
      from public.ornaments o
      join public.forest_ornaments f on f.ornament_id = o.id and f.tree_id = v_tree
      where o.moderation_status = 'approved' and not o.is_secret
    ), '[]'::jsonb),
    'secrets', jsonb_build_object(
      'unlocked', coalesce((
        select jsonb_agg(jsonb_build_object('question_key', s.question_key, 'answer', s.answer) order by s.created_at)
        from (
          select question_key, answer, created_at from public.ornaments
          where tree_id = v_tree and is_secret and moderation_status = 'approved'
          order by created_at, id
          limit v_unlocked
        ) s
      ), '[]'::jsonb),
      'locked', v_secret_total - v_unlocked,
      'every', v_every,
      'message_count', v_messages
    )
  );
end $$;

revoke execute on function public.my_rooms() from public, anon;
revoke execute on function public.get_match_room(uuid) from public, anon;
grant execute on function public.my_rooms() to authenticated;
grant execute on function public.get_match_room(uuid) to authenticated;
