-- 체험 모드를 서버 키 없이 시작하기
--
-- 체험 버튼 → 브라우저가 익명 로그인 → public.start_demo() 가 그 익명 계정을 체험 계정으로 만든다.
-- 규칙
--  1. 익명 세션만 체험 계정이 될 수 있다 (카카오 계정은 못 바꾼다 → 실제 트리가 지워질 일이 없다).
--  2. 체험 계정은 닉네임·본인인증(성인)을 미리 채운다 → 숲에 심기까지 서버 키 없이 체험할 수 있다.
--  3. 나머지 규칙(항상 이브 이후, 체험 세계 분리)은 demo_mode 마이그레이션 그대로다.

create function public.start_demo() returns void
  language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_nicks text[] := array['산타지망생', '캐롤중독', '눈오리', '트리장인', '핫초코', '양말요정'];
begin
  if v_me is null or not public.is_anonymous_user() then
    raise exception '체험은 익명 세션에서만 시작할 수 있어요' using errcode = '42501';
  end if;

  perform public.demo_prepare(v_me);

  update public.profiles set nickname = v_nicks[1 + floor(random() * 6)::int] where id = v_me;
  insert into public.user_verifications (user_id, is_adult, gender)
  values (v_me, true, case when random() < 0.5 then 'female' else 'male' end)
  on conflict (user_id) do nothing;
end $$;

-- 지금 로그인한 계정이 체험 계정인지 (화면이 익명 체험 계정을 로그인한 사람으로 인정할 때 쓴다)
create function public.am_i_demo() returns boolean
  language sql stable security definer set search_path = '' as $$
    select private.is_demo((select auth.uid()))
  $$;

revoke execute on function public.start_demo() from public, anon;
revoke execute on function public.am_i_demo() from public, anon;
grant execute on function public.start_demo() to authenticated;
grant execute on function public.am_i_demo() to authenticated;
