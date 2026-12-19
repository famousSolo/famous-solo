-- 내 트리 선택값과 숲 성별 필터
--
-- 규칙
--  1. 트리 주인은 자기 트리의 keep_choice(추억으로 간직), thanks_message(고마워요)만 바꿀 수 있다.
--  2. ever_planted(한 번이라도 숲에 심었는지, 숲 리포트용)는 심을 때 DB가 채운다. 클라이언트는 못 바꾼다.
--  3. planted_trees.gender(숲 성별 필터용)는 본인인증 결과(user_verifications)에서 DB가 복사한다.
--     user_verifications 는 본인만 읽을 수 있어서 숲에서 쓸 성별을 따로 둔다. 클라이언트가 보낸 값은 무시한다.

-- ─── trees ───
alter table public.trees
  add column keep_choice boolean not null default false,
  add column thanks_message text check (char_length(thanks_message) <= 200),
  add column ever_planted boolean not null default false;

-- 컬럼 단위로만 수정 허용 (owner_id, slug, ever_planted 는 못 바꾼다)
revoke update on public.trees from anon, authenticated;
grant update (keep_choice, thanks_message) on public.trees to authenticated;

create policy "trees update own" on public.trees for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- TODO: 고마워요 메시지를 글 쓴 친구에게 보여주는 방법 (알림·조회 정책)은 아직 없다.

-- ─── planted_trees ───
alter table public.planted_trees
  add column gender text check (gender in ('male', 'female'));

-- 심거나 고칠 때 본인인증 성별을 복사하고, 트리에 "심은 적 있음"을 남긴다.
create function public.handle_planted_tree() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  select v.gender into new.gender
  from public.trees t
  join public.user_verifications v on v.user_id = t.owner_id
  where t.id = new.tree_id;

  update public.trees set ever_planted = true where id = new.tree_id;
  return new;
end $$;

revoke execute on function public.handle_planted_tree() from public, anon, authenticated;

create trigger on_planted_tree_write
  before insert or update on public.planted_trees
  for each row execute function public.handle_planted_tree();
