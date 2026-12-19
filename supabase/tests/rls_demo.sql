-- 체험 모드 테스트. 실행: npm run db:test
-- 작성 기간(12/1~12/23) 중에 실행한다고 가정한다. 끝에 rollback 하므로 데이터가 남지 않는다.
begin;

-- 실제 사용자 R (숲에 심은 상태를 관리자 권한으로 만든다)
insert into auth.users (id, raw_user_meta_data, aud, role)
values ('00000000-0000-0000-0000-0000000000a0', '{"nickname":"실제"}', 'authenticated', 'authenticated'),
       ('00000000-0000-0000-0000-0000000000d0', '{"nickname":"체험"}', 'authenticated', 'authenticated');
insert into public.trees (id, owner_id)
values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a0');
insert into public.planted_trees (tree_id, age_band, region, seeking_gender)
values ('00000000-0000-0000-0000-0000000000a1', '25-29', '서울', 'any');

-- 체험 계정 준비 (서버가 관리자 키로 부른다)
select public.demo_prepare('00000000-0000-0000-0000-0000000000d0');

-- 로그인 사용자는 demo_prepare 를 부를 수 없다
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a0","role":"authenticated"}', true);
do $$ begin
  begin
    perform public.demo_prepare('00000000-0000-0000-0000-0000000000a0');
    raise exception 'demo_prepare 는 서버 전용이어야 함';
  exception when insufficient_privilege then null;
  end;
  assert not public.is_unsealed(), '실제 사용자는 실제 날짜 기준이어야 함';
end $$;

-- 체험 계정: 이브 이후로 보이고, 자기 트리 글 4개, 숲에는 체험 나무만
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d0","role":"authenticated"}', true);
do $$ begin
  assert public.is_unsealed() and public.is_forest_open(), '체험 계정은 이브 이후여야 함';
  assert not public.is_write_open() or now() < public.event_unseal_at(), '작성 기간은 바꾸지 않음';
  assert (select count(*) from public.ornaments o join public.trees t on t.id = o.tree_id
          where t.owner_id = '00000000-0000-0000-0000-0000000000d0') = 4, '체험 트리에 글 4개';
  assert (select count(*) from public.planted_trees) = 8, '숲에는 체험 나무 8그루만 보여야 함';
  assert not exists (select 1 from public.planted_trees where tree_id = '00000000-0000-0000-0000-0000000000a1'),
    '실제 사용자의 나무는 안 보여야 함';
end $$;

-- 체험 계정이 심으면 봇 3명이 먼저 별을 달아 둔다 → 그중 한 명에게 별을 달면 매칭
reset role;
insert into public.user_verifications (user_id, is_adult, gender)
values ('00000000-0000-0000-0000-0000000000d0', true, 'female');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d0","role":"authenticated"}', true);
insert into public.planted_trees (tree_id, age_band, region, seeking_gender)
select id, '25-29', '서울', 'any' from public.trees where owner_id = '00000000-0000-0000-0000-0000000000d0';

-- 실제 사용자 나무에는 별을 달 수 없다
do $$ begin
  begin
    insert into public.stars (to_tree) values ('00000000-0000-0000-0000-0000000000a1');
    raise exception '실제 나무에 별을 달 수 없어야 함';
  exception when insufficient_privilege then null;
  end;
end $$;

insert into public.stars (to_tree)
select t.id from public.trees t where t.owner_id = 'b0000000-0000-0000-0000-000000000001';
do $$ begin
  assert (select count(*) from public.matches) = 1, '먼저 별을 단 봇에게 별을 달면 매칭';
end $$;

-- 익명 세션은 start_demo() 로 체험 계정이 된다 (서버 키 불필요). 카카오 계정은 못 한다
reset role;
insert into auth.users (id, aud, role, is_anonymous)
values ('00000000-0000-0000-0000-0000000000e0', 'authenticated', 'authenticated', true);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a0","role":"authenticated","is_anonymous":false}', true);
do $$ begin
  begin
    perform public.start_demo();
    raise exception '카카오(익명 아닌) 계정은 체험으로 바뀌면 안 됨';
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e0","role":"authenticated","is_anonymous":true}', true);
select public.start_demo();
do $$ begin
  assert public.am_i_demo(), '익명 세션이 체험 계정이 되어야 함';
  assert (select is_adult from public.user_verifications where user_id = '00000000-0000-0000-0000-0000000000e0'),
    '체험 계정은 본인인증이 미리 되어 있어야 함';
  assert (select count(*) from public.trees where owner_id = '00000000-0000-0000-0000-0000000000e0') = 1,
    '체험 트리가 만들어져야 함';
end $$;

select 'ALL DEMO TESTS PASSED' as result;
rollback;
