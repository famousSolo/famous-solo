-- 대화: 안 읽은 메시지 수
--  - match_reads: 사람별로 대화방을 마지막으로 읽은 시각 (기기가 달라도 같은 값)
--  - mark_room_read(): 대화방을 볼 때 호출 (당사자만)
--  - my_rooms(): unread_count(상대가 보낸 메시지 중 마지막으로 읽은 뒤 온 것) 추가

create table public.match_reads (
  match_id uuid not null references public.matches (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  last_read_at timestamptz not null default now(),
  primary key (match_id, user_id)
);

alter table public.match_reads enable row level security;
grant select on public.match_reads to authenticated;
create policy "match_reads self read" on public.match_reads for select
  to authenticated using (user_id = (select auth.uid()));
-- 쓰기는 mark_room_read() 로만 한다

create function public.mark_room_read(p_match_id uuid) returns void
  language sql volatile security definer set search_path = '' as $$
    insert into public.match_reads (match_id, user_id, last_read_at)
    select id, (select auth.uid()), now() from public.matches
    where id = p_match_id and (select auth.uid()) in (user_a, user_b)
    on conflict (match_id, user_id) do update set last_read_at = excluded.last_read_at
  $$;

-- 반환 컬럼이 바뀌므로 다시 만든다
drop function public.my_rooms();
create function public.my_rooms()
  returns table (
    match_id uuid,
    partner_id uuid,
    partner_nickname text,
    last_body text,
    last_at timestamptz,
    unread_count integer
  )
  language sql stable security definer set search_path = '' as $$
    select
      m.id,
      p.id,
      p.nickname,
      last.body,
      coalesce(last.created_at, m.created_at),
      (
        select count(*)::int from public.messages x
        where x.match_id = m.id
          and x.sender_id <> (select auth.uid())
          and x.created_at > coalesce(
            (select r.last_read_at from public.match_reads r
             where r.match_id = m.id and r.user_id = (select auth.uid())),
            '-infinity'::timestamptz)
      )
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

revoke execute on function public.my_rooms() from public, anon;
revoke execute on function public.mark_room_read(uuid) from public, anon;
grant execute on function public.my_rooms() to authenticated;
grant execute on function public.mark_room_read(uuid) to authenticated;
