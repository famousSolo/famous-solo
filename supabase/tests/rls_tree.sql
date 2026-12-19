-- 내 트리 선택값·숲 성별 테스트. 실행: npm run db:test
-- 끝에 rollback 하므로 데이터가 남지 않는다.
begin;

insert into auth.users (id, raw_user_meta_data, aud, role)
values ('00000000-0000-0000-0000-00000000000a', '{"name":"주인"}', 'authenticated', 'authenticated'),
       ('00000000-0000-0000-0000-00000000000b', '{"name":"남"}', 'authenticated', 'authenticated');

insert into public.trees (id, owner_id)
values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a');

-- 주인은 간직 선택·고마워요를 바꿀 수 있다
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
update public.trees set keep_choice = true, thanks_message = '고마워!';
do $$ begin
  assert (select keep_choice from public.trees where id = '00000000-0000-0000-0000-0000000000a1'),
    '주인은 keep_choice 를 바꿀 수 있어야 함';
end $$;

-- 주인도 ever_planted·slug 는 못 바꾼다
do $$ begin
  begin
    update public.trees set ever_planted = true;
    raise exception 'ever_planted 수정이 막혀야 함';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.trees set slug = 'hacked';
    raise exception 'slug 수정이 막혀야 함';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 남의 트리는 못 바꾼다 (0행)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
update public.trees set thanks_message = '남이 씀';
do $$ begin
  assert (select thanks_message from public.trees where id = '00000000-0000-0000-0000-0000000000a1') = '고마워!',
    '남의 트리는 바꿀 수 없어야 함';
end $$;

-- 심으면 성별은 본인인증 값으로 채워지고(보낸 값 무시), 심은 적 있음이 남는다
-- (숲이 열린 날짜가 아니어도 확인하도록 관리자 권한으로 넣는다)
reset role;
insert into public.user_verifications (user_id, is_adult, gender)
values ('00000000-0000-0000-0000-00000000000a', true, 'female');
insert into public.planted_trees (tree_id, age_band, region, seeking_gender, gender)
values ('00000000-0000-0000-0000-0000000000a1', '25-29', '서울', 'any', 'male');
do $$ begin
  assert (select gender from public.planted_trees where tree_id = '00000000-0000-0000-0000-0000000000a1') = 'female',
    '숲 성별은 본인인증 값이어야 함';
  assert (select ever_planted from public.trees where id = '00000000-0000-0000-0000-0000000000a1'),
    '심으면 ever_planted 가 true 여야 함';
end $$;

select 'ALL RLS TREE TESTS PASSED' as result;
rollback;
