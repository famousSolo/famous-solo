-- Supabase advisors 경고 정리 (클라우드 첫 배포 직후)
--  1. 트리거 함수와 RPC 함수의 불필요한 EXECUTE 권한 회수
--  2. 함수 search_path 고정
--  3. RLS 정책의 auth.uid()를 (select auth.uid())로 감싸 행마다 재계산하지 않게 함

-- ─── 1. 실행 권한 ───
-- 트리거 함수는 API(rpc)로 호출될 이유가 없다. 트리거 실행에는 EXECUTE 권한이 필요 없다.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_new_star() from public, anon, authenticated;
revoke execute on function public.handle_ornament_update() from public, anon, authenticated;
-- 도착한 오너먼트 수는 로그인한 트리 주인만 쓴다.
revoke execute on function public.my_ornament_count() from public, anon;
grant execute on function public.my_ornament_count() to authenticated;

-- ─── 2. search_path 고정 ───
alter function public.event_write_opens_at() set search_path = '';
alter function public.event_unseal_at() set search_path = '';
alter function public.event_forest_closes_at() set search_path = '';
alter function public.is_unsealed() set search_path = '';
alter function public.is_write_open() set search_path = '';
alter function public.is_forest_open() set search_path = '';
alter function public.is_anonymous_user() set search_path = '';
alter function public.daily_star_limit() set search_path = '';
alter function public.handle_ornament_update() set search_path = '';

-- ─── 3. RLS 성능: auth.uid()를 쿼리당 한 번만 계산 ───
alter policy "profiles self update" on public.profiles
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

alter policy "verification self read" on public.user_verifications
  using (user_id = (select auth.uid()));

alter policy "trees create own" on public.trees
  with check (owner_id = (select auth.uid()) and not (select public.is_anonymous_user()));
alter policy "trees delete own" on public.trees
  using (owner_id = (select auth.uid()));

alter policy "ornaments author read" on public.ornaments
  using (author_id = (select auth.uid()));
alter policy "ornaments write" on public.ornaments
  with check (
    author_id = (select auth.uid())
    and (select public.is_write_open())
    and not private.owns_tree(tree_id)
  );
alter policy "ornaments author edit before unseal" on public.ornaments
  using (author_id = (select auth.uid()) and not (select public.is_unsealed()))
  with check (author_id = (select auth.uid()));
alter policy "ornaments author delete before unseal" on public.ornaments
  using (author_id = (select auth.uid()) and not (select public.is_unsealed()));

alter policy "plant own tree" on public.planted_trees
  with check (
    private.owns_tree(tree_id)
    and (select public.is_forest_open())
    and (select private.is_adult((select auth.uid())))
    and private.approved_ornament_count(tree_id) >= 3
  );

alter policy "stars self read" on public.stars
  using (from_user = (select auth.uid()));
alter policy "stars give" on public.stars
  with check (
    from_user = (select auth.uid())
    and (select public.is_forest_open())
    and (select private.my_planted_tree_id()) is not null
    and not private.owns_tree(to_tree)
    and (select private.stars_sent_today()) < public.daily_star_limit()
  );

alter policy "matches member read" on public.matches
  using ((select auth.uid()) in (user_a, user_b));
alter policy "messages member send" on public.messages
  with check (sender_id = (select auth.uid()) and private.is_match_member(match_id));
