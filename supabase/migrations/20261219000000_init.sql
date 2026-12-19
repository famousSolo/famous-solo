-- 소문난 솔로 초기 스키마
--
-- 핵심 규칙은 RLS로 DB에서 강제한다 (UI만 믿지 않는다).
--  1. 개봉 전(12/24 0시 KST 이전) 롤링페이퍼 내용은 작성자 본인만 볼 수 있다. 트리 주인도 못 본다.
--  2. 작성자는 개봉 전까지만 자기 글을 고치거나 지울 수 있다.
--  3. 개봉 후 트리 주인은 검수를 통과한(approved) 글만 본다.
--  4. 숲에는 주인이 고른 글만, 숲이 열린 동안만 보인다. 비밀 오너먼트는 숲에 걸 수 없다.
--  5. 별은 보낸 사람만 본다. 서로 별을 달면 매칭이 생긴다.

-- RLS 헬퍼는 API(PostgREST)에 노출되지 않는 private 스키마에 둔다.
-- (public에 두면 누구나 rpc로 호출해 다른 트리의 오너먼트 수 등을 알아낼 수 있다)
create schema private;
grant usage on schema private to authenticated;

-- ─────────────────────────────────────────────
-- 일정 (src/lib/schedule.ts 와 값을 맞출 것)
-- ─────────────────────────────────────────────
create function public.event_write_opens_at() returns timestamptz
  language sql immutable as $$ select '2026-12-01 00:00:00+09'::timestamptz $$;
create function public.event_unseal_at() returns timestamptz
  language sql immutable as $$ select '2026-12-24 00:00:00+09'::timestamptz $$;
create function public.event_forest_closes_at() returns timestamptz
  language sql immutable as $$ select '2026-12-26 00:00:00+09'::timestamptz $$;

create function public.is_unsealed() returns boolean
  language sql stable as $$ select now() >= public.event_unseal_at() $$;
create function public.is_write_open() returns boolean
  language sql stable as $$
    select now() >= public.event_write_opens_at() and now() < public.event_unseal_at()
  $$;
create function public.is_forest_open() returns boolean
  language sql stable as $$
    select now() >= public.event_unseal_at() and now() < public.event_forest_closes_at()
  $$;

create function public.is_anonymous_user() returns boolean
  language sql stable as $$
    select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
  $$;

-- ─────────────────────────────────────────────
-- 프로필
-- ─────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 20),
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nickname)
  values (
    new.id,
    left(coalesce(
      nullif(new.raw_user_meta_data ->> 'nickname', ''), -- 카카오 OIDC
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'user_name', ''),
      '솔로'
    ), 20)
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 본인인증 결과. 서버(secret key)만 쓴다. 클라이언트는 자기 것만 읽는다.
create table public.user_verifications (
  user_id uuid primary key references auth.users (id) on delete cascade,
  is_adult boolean not null,
  gender text not null check (gender in ('male', 'female')),
  verified_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────
-- 트리 (1인 1트리) & 롤링페이퍼 오너먼트
-- ─────────────────────────────────────────────
create table public.trees (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  slug text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  created_at timestamptz not null default now()
);

create table public.ornaments (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.trees (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null default auth.uid(),
  author_nickname text not null check (char_length(author_nickname) between 1 and 20),
  question_key text not null check (question_key in ('unexpected', 'fun_together', 'recommend', 'free')),
  answer text not null check (char_length(answer) between 1 and 300),
  cupid_stamp boolean not null default false, -- "이 친구 연애 추천함" 도장
  is_secret boolean not null default false,   -- 매칭된 상대만 볼 수 있음
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index ornaments_tree_id_idx on public.ornaments (tree_id);
create index ornaments_author_id_idx on public.ornaments (author_id);

-- 글을 고치면 다시 검수 대기로 돌린다.
create function public.handle_ornament_update() returns trigger
  language plpgsql as $$
begin
  new.updated_at := now();
  if new.answer is distinct from old.answer or new.author_nickname is distinct from old.author_nickname then
    new.moderation_status := 'pending';
  end if;
  return new;
end $$;

create trigger on_ornament_update
  before update on public.ornaments
  for each row execute function public.handle_ornament_update();

-- RLS 정책 안에서 테이블끼리 서로 참조하며 재귀하지 않도록 security definer 헬퍼를 쓴다.
create function private.owns_tree(p_tree_id uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
    select exists (select 1 from public.trees where id = p_tree_id and owner_id = auth.uid())
  $$;

create function private.approved_ornament_count(p_tree_id uuid) returns integer
  language sql stable security definer set search_path = '' as $$
    select count(*)::int from public.ornaments
    where tree_id = p_tree_id and moderation_status = 'approved'
  $$;

-- 개봉 전 트리 주인에게 보여줄 "도착한 오너먼트 수". 내용은 주지 않는다.
create function public.my_ornament_count() returns integer
  language sql stable security definer set search_path = '' as $$
    select count(*)::int
    from public.ornaments o join public.trees t on t.id = o.tree_id
    where t.owner_id = auth.uid() and o.moderation_status <> 'rejected'
  $$;

-- ─────────────────────────────────────────────
-- 숲: 트리 심기, 숲에 건 글, 별, 매칭, 대화
-- ─────────────────────────────────────────────
create table public.planted_trees (
  tree_id uuid primary key references public.trees (id) on delete cascade,
  age_band text not null check (age_band in ('20-24', '25-29', '30-34', '35-39', '40+')),
  region text not null check (char_length(region) between 1 and 20), -- 시 단위
  seeking_gender text not null check (seeking_gender in ('male', 'female', 'any')),
  keywords text[] not null default '{}', -- AI 키워드 카드
  photo_path text,                       -- 선택. 숲에서는 보이지 않는다.
  planted_at timestamptz not null default now()
);

create table public.forest_ornaments (
  tree_id uuid not null references public.planted_trees (tree_id) on delete cascade,
  ornament_id uuid not null references public.ornaments (id) on delete cascade,
  primary key (tree_id, ornament_id)
);

create function private.is_forest_ornament_candidate(p_tree_id uuid, p_ornament_id uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
    select exists (
      select 1 from public.ornaments o
      where o.id = p_ornament_id and o.tree_id = p_tree_id
        and o.moderation_status = 'approved' and not o.is_secret
    )
  $$;

create function private.is_adult(p_user_id uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
    select coalesce((select is_adult from public.user_verifications where user_id = p_user_id), false)
  $$;

create function private.my_planted_tree_id() returns uuid
  language sql stable security definer set search_path = '' as $$
    select p.tree_id from public.planted_trees p join public.trees t on t.id = p.tree_id
    where t.owner_id = auth.uid()
  $$;

create table public.stars (
  from_user uuid not null references auth.users (id) on delete cascade default auth.uid(),
  to_tree uuid not null references public.planted_trees (tree_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (from_user, to_tree)
);

-- 하루 무료 별 개수 (KST 기준 하루)
create function public.daily_star_limit() returns integer
  language sql immutable as $$ select 5 $$;

create function private.stars_sent_today() returns integer
  language sql stable security definer set search_path = '' as $$
    select count(*)::int from public.stars
    where from_user = auth.uid()
      and (created_at at time zone 'Asia/Seoul')::date = (now() at time zone 'Asia/Seoul')::date
  $$;

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users (id) on delete cascade,
  user_b uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);

create function public.handle_new_star() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_to_owner uuid;
  v_from_tree uuid;
begin
  select owner_id into v_to_owner from public.trees where id = new.to_tree;
  select id into v_from_tree from public.trees where owner_id = new.from_user;

  if v_from_tree is not null and exists (
    select 1 from public.stars where from_user = v_to_owner and to_tree = v_from_tree
  ) then
    insert into public.matches (user_a, user_b)
    values (least(new.from_user, v_to_owner), greatest(new.from_user, v_to_owner))
    on conflict do nothing;
  end if;
  return new;
end $$;

create trigger on_star_created
  after insert on public.stars
  for each row execute function public.handle_new_star();

create table public.messages (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index messages_match_id_idx on public.messages (match_id, created_at);

create function private.is_match_member(p_match_id uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
    select exists (
      select 1 from public.matches
      where id = p_match_id and auth.uid() in (user_a, user_b)
    )
  $$;

-- ─────────────────────────────────────────────
-- RLS
-- ─────────────────────────────────────────────
-- 기본 권한에 기대지 않고 명시적으로 부여한다. 실제 접근 범위는 아래 RLS가 정한다.
grant select on public.profiles, public.trees to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage on all sequences in schema public to authenticated;

alter table public.profiles enable row level security;
alter table public.user_verifications enable row level security;
alter table public.trees enable row level security;
alter table public.ornaments enable row level security;
alter table public.planted_trees enable row level security;
alter table public.forest_ornaments enable row level security;
alter table public.stars enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;

-- profiles: 닉네임은 공개, 수정은 본인만
create policy "profiles readable" on public.profiles for select using (true);
create policy "profiles self update" on public.profiles for update
  to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- user_verifications: 본인만 읽기. 쓰기는 서버 전용(secret key는 RLS를 우회한다)
create policy "verification self read" on public.user_verifications for select
  to authenticated using (user_id = auth.uid());

-- trees: 링크로 들어온 친구가 찾을 수 있게 공개. 생성은 카카오 로그인 사용자만
create policy "trees readable" on public.trees for select using (true);
create policy "trees create own" on public.trees for insert
  to authenticated with check (owner_id = auth.uid() and not public.is_anonymous_user());
create policy "trees delete own" on public.trees for delete
  to authenticated using (owner_id = auth.uid());

-- ornaments
create policy "ornaments author read" on public.ornaments for select
  to authenticated using (author_id = auth.uid());
create policy "ornaments owner read after unseal" on public.ornaments for select
  to authenticated using (
    public.is_unsealed() and moderation_status = 'approved' and private.owns_tree(tree_id)
  );
create policy "ornaments forest read" on public.ornaments for select
  to authenticated using (
    public.is_forest_open() and not is_secret and moderation_status = 'approved'
    and exists (select 1 from public.forest_ornaments f where f.ornament_id = ornaments.id)
  );
-- TODO: 비밀 오너먼트를 매칭 상대가 대화 진행에 따라 하나씩 여는 정책
create policy "ornaments write" on public.ornaments for insert
  to authenticated with check (
    author_id = auth.uid() and public.is_write_open() and not private.owns_tree(tree_id)
  );
create policy "ornaments author edit before unseal" on public.ornaments for update
  to authenticated using (author_id = auth.uid() and not public.is_unsealed())
  with check (author_id = auth.uid());
create policy "ornaments author delete before unseal" on public.ornaments for delete
  to authenticated using (author_id = auth.uid() and not public.is_unsealed());

-- 클라이언트가 검수 상태·트리·작성자를 바꾸지 못하도록 컬럼 단위로 권한을 좁힌다.
revoke insert, update on public.ornaments from anon, authenticated;
grant insert (tree_id, author_nickname, question_key, answer, cupid_stamp, is_secret)
  on public.ornaments to authenticated;
grant update (author_nickname, question_key, answer, cupid_stamp, is_secret)
  on public.ornaments to authenticated;

-- planted_trees: 숲이 열린 동안 로그인 사용자에게 공개
create policy "planted readable in forest" on public.planted_trees for select
  to authenticated using (public.is_forest_open() or private.owns_tree(tree_id));
create policy "plant own tree" on public.planted_trees for insert
  to authenticated with check (
    private.owns_tree(tree_id)
    and public.is_forest_open()
    and private.is_adult(auth.uid())
    and private.approved_ornament_count(tree_id) >= 3
  );
create policy "update own planted" on public.planted_trees for update
  to authenticated using (private.owns_tree(tree_id)) with check (private.owns_tree(tree_id));
create policy "unplant own tree" on public.planted_trees for delete
  to authenticated using (private.owns_tree(tree_id));

-- forest_ornaments
create policy "forest ornaments readable" on public.forest_ornaments for select
  to authenticated using (public.is_forest_open() or private.owns_tree(tree_id));
create policy "forest ornaments pick own" on public.forest_ornaments for insert
  to authenticated with check (
    private.owns_tree(tree_id) and private.is_forest_ornament_candidate(tree_id, ornament_id)
  );
create policy "forest ornaments unpick own" on public.forest_ornaments for delete
  to authenticated using (private.owns_tree(tree_id));

-- stars: 보낸 사람만 본다 (한쪽만 단 별은 상대가 모른다)
create policy "stars self read" on public.stars for select
  to authenticated using (from_user = auth.uid());
create policy "stars give" on public.stars for insert
  to authenticated with check (
    from_user = auth.uid()
    and public.is_forest_open()
    and private.my_planted_tree_id() is not null
    and not private.owns_tree(to_tree)
    and private.stars_sent_today() < public.daily_star_limit()
  );

-- matches / messages: 당사자만. 숲이 닫혀도 대화방은 유지된다.
create policy "matches member read" on public.matches for select
  to authenticated using (auth.uid() in (user_a, user_b));
create policy "messages member read" on public.messages for select
  to authenticated using (private.is_match_member(match_id));
create policy "messages member send" on public.messages for insert
  to authenticated with check (sender_id = auth.uid() and private.is_match_member(match_id));

alter publication supabase_realtime add table public.messages, public.matches;
