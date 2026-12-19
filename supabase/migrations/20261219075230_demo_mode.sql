-- 체험 모드 (배포 사이트에서도 쓰는 체험 계정)
--
-- 규칙
--  1. 체험 계정(private.demo_users)은 DB 에서도 항상 "이브 자정 이후"다 (개봉·숲이 열려 있음).
--     작성 기간(is_write_open)은 바꾸지 않는다 → 체험 계정이 실제 트리에 마감 후 글을 쓸 수 없다.
--  2. 체험 세계와 실제 세계는 분리된다. 숲의 나무·숲에 건 글·별은 같은 세계끼리만 보이고 달 수 있다.
--  3. 체험 계정·체험 봇은 서버(관리자 키)만 만든다: public.demo_prepare() 는 service_role 전용.
--  4. 체험 계정이 숲에 심으면 체험 봇 3명이 먼저 별을 달아 둔다 (별을 달면 바로 매칭되는 체험).

create table private.demo_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  is_bot boolean not null default false,
  created_at timestamptz not null default now()
);

create function private.is_demo(p_user_id uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
    select exists (select 1 from private.demo_users where user_id = p_user_id)
  $$;

-- 트리 주인과 나(auth.uid())가 같은 세계인지
create function private.same_world(p_tree_id uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
    select private.is_demo((select owner_id from public.trees where id = p_tree_id))
         = private.is_demo((select auth.uid()))
  $$;

-- ─── 1. 체험 계정은 항상 이브 이후 ───
create or replace function public.is_unsealed() returns boolean
  language sql stable set search_path = '' as $$
    select now() >= public.event_unseal_at() or private.is_demo((select auth.uid()))
  $$;

create or replace function public.is_forest_open() returns boolean
  language sql stable set search_path = '' as $$
    select (now() >= public.event_unseal_at() and now() < public.event_forest_closes_at())
        or private.is_demo((select auth.uid()))
  $$;

-- ─── 2. 세계 분리 ───
alter policy "planted readable in forest" on public.planted_trees
  using ((public.is_forest_open() and private.same_world(tree_id)) or private.owns_tree(tree_id));

alter policy "forest ornaments readable" on public.forest_ornaments
  using ((public.is_forest_open() and private.same_world(tree_id)) or private.owns_tree(tree_id));

alter policy "ornaments forest read" on public.ornaments
  using (
    public.is_forest_open() and not is_secret and moderation_status = 'approved'
    and exists (select 1 from public.forest_ornaments f where f.ornament_id = ornaments.id)
    and private.same_world(tree_id)
  );

alter policy "stars give" on public.stars
  with check (
    from_user = (select auth.uid())
    and (select public.is_forest_open())
    and (select private.my_planted_tree_id()) is not null
    and not private.owns_tree(to_tree)
    and private.same_world(to_tree)
    and (select private.stars_sent_today()) < public.daily_star_limit()
  );

-- ─── 3. 체험 계정 준비 (서버 전용) ───
-- 이미 만들어진 auth 사용자(p_user)를 체험 계정으로 표시하고, 트리와 친구 글 4개를 새로 채운다.
-- 체험 봇 8명과 그 나무가 없으면 만든다. 이틀 지난 체험 계정은 정리한다.
create function public.demo_prepare(p_user uuid) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  v_tree uuid;
  i int;
  v_bot uuid;
  v_bot_tree uuid;
  v_nicks text[] := array['눈사람', '루돌프코', '진저쿠키', '겨울잠곰', '귤까는중', '붕어빵', '털장갑', '코코아'];
  v_kw text[][] := array[array['다정함', '센스있음'], array['웃김', '활발함'], array['차분함', '든든함'], array['요리 잘함', '성실함']];
  v_a1 text[] := array['진짜 다정해요. 친구 생일을 절대 안 까먹어요', '패션 센스가 좋아서 옷 고를 때 항상 물어봐요', '조용히 챙겨주는 따뜻한 사람', '보드게임 하면 무조건 이기는 전략가'];
  v_a2 text[] := array['같이 여행 가면 계획을 완벽하게 짜줘요', '웃음소리가 커서 같이 있으면 덩달아 웃게 됨', '맛집 탐방 같이 다니기 최고', '영화 보고 수다 떨기'];
  v_a3 text[] := array['책임감 있고 성실해요', '에너지가 밝아서 주변이 환해져요', '믿음직하고 듬직한 친구', '요리를 정말 잘해요'];
begin
  -- 오래된 체험 계정 정리 (봇 제외)
  delete from auth.users u using private.demo_users d
  where d.user_id = u.id and not d.is_bot and d.created_at < now() - interval '2 days';

  insert into private.demo_users (user_id) values (p_user) on conflict do nothing;

  -- 체험 봇과 숲 (한 번만 만든다)
  for i in 1..8 loop
    v_bot := ('b0000000-0000-0000-0000-00000000000' || i)::uuid;
    if not exists (select 1 from auth.users where id = v_bot) then
      insert into auth.users (instance_id, id, aud, role, raw_user_meta_data, created_at, updated_at)
      values ('00000000-0000-0000-0000-000000000000', v_bot, 'authenticated', 'authenticated',
              jsonb_build_object('nickname', v_nicks[i]), now(), now());
      insert into private.demo_users (user_id, is_bot) values (v_bot, true);
      insert into public.trees (owner_id) values (v_bot) returning id into v_bot_tree;
      insert into public.ornaments (tree_id, author_id, author_nickname, question_key, answer, moderation_status)
      values (v_bot_tree, null, '친구', 'unexpected', v_a1[1 + i % 4], 'approved'),
             (v_bot_tree, null, '친구', 'fun_together', v_a2[1 + i % 4], 'approved'),
             (v_bot_tree, null, '친구', 'recommend', v_a3[1 + i % 4], 'approved');
      insert into public.user_verifications (user_id, is_adult, gender)
      values (v_bot, true, case when i % 2 = 0 then 'female' else 'male' end);
      insert into public.planted_trees (tree_id, age_band, region, seeking_gender, keywords)
      values (v_bot_tree,
              (array['20-24', '25-29', '30-34', '35-39'])[1 + i % 4],
              (array['서울', '경기', '부산', '인천', '대구'])[1 + i % 5],
              'any',
              v_kw[1 + i % 4:1 + i % 4][1:2]);
      insert into public.forest_ornaments (tree_id, ornament_id)
      select v_bot_tree, id from public.ornaments where tree_id = v_bot_tree;
    end if;
  end loop;

  -- 체험 계정의 트리를 새로 만든다 (다시 체험할 때 처음부터)
  delete from public.trees where owner_id = p_user;
  delete from public.stars where from_user = p_user;
  delete from public.matches where p_user in (user_a, user_b);
  insert into public.trees (owner_id) values (p_user) returning id into v_tree;
  insert into public.ornaments (tree_id, author_id, author_nickname, question_key, answer, cupid_stamp, is_secret, moderation_status, created_at)
  values
    (v_tree, null, '수빈', 'unexpected', '겉으론 차분한데 노래방 가면 텐션 폭발해요', false, false, 'approved', now() - interval '4 hours'),
    (v_tree, null, '도윤', 'fun_together', '같이 요리하면 시간 가는 줄 몰라요. 김치찌개가 식당보다 맛있음', false, false, 'approved', now() - interval '3 hours'),
    (v_tree, null, '하은', 'recommend', '다정하고 배려심이 넘쳐요. 강력 추천합니다', true, false, 'approved', now() - interval '2 hours'),
    (v_tree, null, '서준', 'free', '사실 고양이 얘기만 나오면 눈이 반짝여요', false, true, 'approved', now() - interval '1 hour');
end $$;

revoke execute on function public.demo_prepare(uuid) from public, anon, authenticated;
grant execute on function public.demo_prepare(uuid) to service_role;

-- ─── 4. 체험 계정이 심으면 봇 3명이 먼저 별을 단다 ───
create function public.handle_demo_planted() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid;
begin
  select owner_id into v_owner from public.trees where id = new.tree_id;
  if private.is_demo(v_owner) and not exists (
    select 1 from private.demo_users where user_id = v_owner and is_bot
  ) then
    insert into public.stars (from_user, to_tree)
    select d.user_id, new.tree_id from private.demo_users d
    where d.is_bot order by d.user_id limit 3
    on conflict do nothing;
  end if;
  return new;
end $$;

revoke execute on function public.handle_demo_planted() from public, anon, authenticated;

create trigger on_demo_planted
  after insert on public.planted_trees
  for each row execute function public.handle_demo_planted();
