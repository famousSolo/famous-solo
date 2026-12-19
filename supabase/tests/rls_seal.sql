-- 봉인 규칙 스모크 테스트. 실행: npm run db:test
-- 작성 기간(12/1~12/23) 중에 실행한다고 가정한다. 끝에 rollback 하므로 데이터가 남지 않는다.
begin;

insert into auth.users (id, raw_user_meta_data, aud, role)
values ('00000000-0000-0000-0000-00000000000a', '{"name":"주인"}', 'authenticated', 'authenticated'),
       ('00000000-0000-0000-0000-00000000000b', '{"name":"친구"}', 'authenticated', 'authenticated');

insert into public.trees (id, owner_id)
values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a');

-- 친구가 글을 쓴다
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
insert into public.ornaments (tree_id, author_nickname, question_key, answer)
values ('00000000-0000-0000-0000-0000000000a1', '친구', 'recommend', '요리를 정말 잘해요');

do $$ begin
  assert (select count(*) from public.ornaments) = 1, '작성자는 자기 글을 볼 수 있어야 함';
end $$;

-- 작성자는 검수 상태를 바꿀 수 없다
do $$ begin
  begin
    update public.ornaments set moderation_status = 'approved';
    raise exception 'moderation_status 수정이 막혀야 함';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 트리 주인은 개봉 전 내용을 못 보고 개수만 본다
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
do $$ begin
  assert (select count(*) from public.ornaments) = 0, '주인은 개봉 전 글을 볼 수 없어야 함';
  assert public.my_ornament_count() = 1, '주인은 도착한 개수는 알 수 있어야 함';
end $$;

-- 주인은 자기 트리에 글을 쓸 수 없다
do $$ begin
  begin
    insert into public.ornaments (tree_id, author_nickname, question_key, answer)
    values ('00000000-0000-0000-0000-0000000000a1', '나', 'free', '셀프 칭찬');
    raise exception '셀프 작성이 막혀야 함';
  exception when insufficient_privilege then null;
  end;
end $$;

-- private 헬퍼는 API(anon)에서 호출할 수 없다
reset role;
set local role anon;
do $$ begin
  begin
    perform private.approved_ornament_count('00000000-0000-0000-0000-0000000000a1');
    raise exception 'anon이 private 헬퍼를 호출할 수 없어야 함';
  exception when insufficient_privilege then null;
  end;
end $$;

select 'ALL RLS SEAL TESTS PASSED' as result;
rollback;
