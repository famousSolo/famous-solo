-- 대화(채팅) 규칙 테스트.
-- 실행: docker exec -i supabase_db_famous-solo psql -U postgres -v ON_ERROR_STOP=1 -f - < supabase/tests/rls_chat.sql
-- (npm run db:test 는 아직 rls_seal.sql 만 실행한다)
-- 끝에 rollback 하므로 데이터가 남지 않는다.
begin;

-- A(나) · B(상대) · C(제3자)
insert into auth.users (id, raw_user_meta_data, aud, role) values
  ('00000000-0000-0000-0000-0000000000a0', '{"name":"에이"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b0', '{"name":"비"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c0', '{"name":"씨"}', 'authenticated', 'authenticated');

insert into public.trees (id, owner_id) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a0'),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b0');

insert into public.planted_trees (tree_id, age_band, region, seeking_gender, keywords) values
  ('00000000-0000-0000-0000-0000000000a1', '25-29', '서울', 'any', '{다정함}'),
  ('00000000-0000-0000-0000-0000000000b1', '25-29', '서울', 'any', '{웃김,요리 잘함}');

-- B의 글: 숲에 건 글 2, 안 건 글 1, 비밀 2(승인), 비밀 1(검수 대기)
insert into public.ornaments (id, tree_id, author_nickname, question_key, answer, is_secret, moderation_status, created_at) values
  ('00000000-0000-0000-0000-00000000b001', '00000000-0000-0000-0000-0000000000b1', '친구1', 'recommend', '숲글1', false, 'approved', now() - interval '6 min'),
  ('00000000-0000-0000-0000-00000000b002', '00000000-0000-0000-0000-0000000000b1', '친구2', 'free', '숲글2', false, 'approved', now() - interval '5 min'),
  ('00000000-0000-0000-0000-00000000b003', '00000000-0000-0000-0000-0000000000b1', '친구3', 'free', '안건글', false, 'approved', now() - interval '4 min'),
  ('00000000-0000-0000-0000-00000000b004', '00000000-0000-0000-0000-0000000000b1', '친구4', 'free', '비밀1', true, 'approved', now() - interval '3 min'),
  ('00000000-0000-0000-0000-00000000b005', '00000000-0000-0000-0000-0000000000b1', '친구5', 'free', '비밀2', true, 'approved', now() - interval '2 min'),
  ('00000000-0000-0000-0000-00000000b006', '00000000-0000-0000-0000-0000000000b1', '친구6', 'free', '비밀검수중', true, 'pending', now() - interval '1 min');

insert into public.forest_ornaments (tree_id, ornament_id) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000b001'),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000b002');

insert into public.matches (id, user_a, user_b) values
  ('00000000-0000-0000-0000-0000000000ab', '00000000-0000-0000-0000-0000000000a0', '00000000-0000-0000-0000-0000000000b0');

set local role authenticated;

-- ─── A: 대화방 정보 ───
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a0","role":"authenticated"}', true);
do $$
declare r jsonb := public.get_match_room('00000000-0000-0000-0000-0000000000ab');
begin
  assert r -> 'partner' ->> 'nickname' = '비', '상대 닉네임';
  assert r -> 'partner' -> 'keywords' = '["웃김", "요리 잘함"]'::jsonb, '상대 키워드';
  assert jsonb_array_length(r -> 'ornaments') = 2, '숲에 건 글만 2개';
  assert r::text not like '%안건글%', '숲에 안 건 글은 보이지 않아야 함';
  assert jsonb_array_length(r -> 'secrets' -> 'unlocked') = 0, '대화 전에는 비밀 오너먼트가 잠겨 있어야 함';
  assert (r -> 'secrets' ->> 'locked')::int = 2, '승인된 비밀 오너먼트 2개 (검수 대기 제외)';
  assert r::text not like '%비밀1%', '잠긴 비밀 오너먼트 내용이 나가면 안 됨';
  assert (select count(*) from public.my_rooms()) = 1, 'A의 대화 목록에 1개';
end $$;

-- ─── 10마디 대화 후 비밀 오너먼트 1개 공개 ───
insert into public.messages (match_id, body)
select '00000000-0000-0000-0000-0000000000ab', '메시지 ' || g from generate_series(1, 10) g;
do $$
declare r jsonb := public.get_match_room('00000000-0000-0000-0000-0000000000ab');
begin
  assert jsonb_array_length(r -> 'secrets' -> 'unlocked') = 1, '10마디 후 1개 공개';
  assert r -> 'secrets' -> 'unlocked' -> 0 ->> 'answer' = '비밀1', '먼저 쓴 비밀 오너먼트부터 공개';
  assert r::text not like '%비밀2%', '두 번째 비밀은 아직 잠겨 있어야 함';
  assert (select last_body from public.my_rooms()) = '메시지 10', '목록에 마지막 메시지';
end $$;

-- ─── 안 읽은 메시지 수 ───
-- A가 보낸 10개는 B에게 안 읽음, A 자신에게는 0
do $$ begin
  assert (select unread_count from public.my_rooms()) = 0, '내가 보낸 메시지는 안 읽음에 안 셈';
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b0","role":"authenticated"}', true);
do $$ begin
  assert (select unread_count from public.my_rooms()) = 10, 'B는 안 읽은 메시지 10개';
end $$;
select public.mark_room_read('00000000-0000-0000-0000-0000000000ab');
do $$ begin
  assert (select unread_count from public.my_rooms()) = 0, '읽음 표시 후 0';
  assert (select count(*) from public.match_reads) = 1, 'B는 자기 읽음 기록만 봄';
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a0","role":"authenticated"}', true);
do $$ begin
  assert (select count(*) from public.match_reads) = 0, 'A는 B의 읽음 기록을 볼 수 없음';
end $$;

-- ─── C(제3자): 볼 수도 보낼 수도 없음 ───
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c0","role":"authenticated"}', true);
do $$ begin
  assert public.get_match_room('00000000-0000-0000-0000-0000000000ab') is null, '제3자는 대화방 정보를 볼 수 없음';
  assert (select count(*) from public.messages) = 0, '제3자는 메시지를 볼 수 없음';
  assert (select count(*) from public.my_rooms()) = 0, '제3자 대화 목록은 비어 있음';
  perform public.mark_room_read('00000000-0000-0000-0000-0000000000ab');
  assert (select count(*) from public.match_reads) = 0, '제3자는 남의 방에 읽음 기록을 만들 수 없음';
  begin
    insert into public.messages (match_id, body) values ('00000000-0000-0000-0000-0000000000ab', '끼어들기');
    raise exception '제3자의 메시지 전송이 막혀야 함';
  exception when insufficient_privilege then null;
  end;
end $$;

-- ─── B가 A를 차단 + 신고 ───
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b0","role":"authenticated"}', true);
insert into public.blocks (blocked_id) values ('00000000-0000-0000-0000-0000000000a0');
insert into public.reports (reported_id, match_id) values ('00000000-0000-0000-0000-0000000000a0', '00000000-0000-0000-0000-0000000000ab');
do $$ begin
  assert (select count(*) from public.reports) = 0, '신고는 쓰기만 가능 (신고자도 읽을 수 없음)';
  assert (select count(*) from public.my_rooms()) = 0, '차단한 쪽 목록에서 사라짐';
end $$;

-- 차단당한 A도 목록에서 사라지고, 보낼 수 없고, 읽을 수 없음
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a0","role":"authenticated"}', true);
do $$ begin
  assert (select count(*) from public.my_rooms()) = 0, '차단당한 쪽 목록에서도 사라짐';
  assert public.get_match_room('00000000-0000-0000-0000-0000000000ab') is null, '차단된 방 정보는 null';
  assert (select count(*) from public.messages) = 0, '차단된 방 메시지는 읽을 수 없음';
  assert (select count(*) from public.blocks) = 0, '남이 나를 차단한 기록은 볼 수 없음';
  begin
    insert into public.messages (match_id, body) values ('00000000-0000-0000-0000-0000000000ab', '차단 후');
    raise exception '차단된 방에 메시지 전송이 막혀야 함';
  exception when insufficient_privilege then null;
  end;
end $$;

-- ─── 로그인 안 한 사용자는 함수 호출 불가 ───
reset role;
set local role anon;
do $$ begin
  begin
    perform public.my_rooms();
    raise exception 'anon이 my_rooms를 호출할 수 없어야 함';
  exception when insufficient_privilege then null;
  end;
end $$;

select 'ALL CHAT TESTS PASSED' as result;
rollback;
