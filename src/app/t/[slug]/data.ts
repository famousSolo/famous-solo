/**
 * /t/[slug] 데이터. 지금은 가짜 DB(@/lib/mock), DB 연동 때 이 파일 안만 바꾸면 된다.
 *
 * TODO(DB) 바꿀 때 참고 (브라우저 클라이언트 @/lib/supabase/client):
 *  - 트리 찾기:   supabase.from("trees").select("id, owner_id, profiles(nickname)").eq("slug", slug).single()
 *  - 익명 로그인: supabase.auth.signInAnonymously()  (AGENTS.md "로그인")
 *  - 내 글:       supabase.from("ornaments").select("*").eq("tree_id", treeId).eq("author_id", user.id).maybeSingle()
 *  - 쓰기/수정/삭제: insert / update / delete (RLS 가 작성 기간·본인만 허용)
 *  - 입력 검증은 @/lib/validation 의 ornamentInput 사용
 */
import type { QuestionKey } from "@/lib/questions";
import { db, delay, nicknameOf, nowIso, save, uid, type Ornament } from "@/lib/mock/db";
import { isAbusive, maskPII } from "@/lib/mock/ai";
import { mockAnonLogin } from "@/lib/mock/seed";
import { currentPhase } from "@/lib/mock/state";

export type TreeInfo = {
  treeId: string;
  ownerNickname: string;
  isMine: boolean;
  canWrite: boolean;
};

export async function getTree(slug: string): Promise<TreeInfo | null> {
  await delay();
  const d = db();
  const t = d.trees.find((x) => x.slug === slug);
  if (!t) return null;
  const phase = currentPhase();
  return {
    treeId: t.id,
    ownerNickname: nicknameOf(t.owner_id),
    isMine: t.owner_id === d.session,
    canWrite: phase === "writing" || phase === "waiting",
  };
}

/** 친구는 가입 없이 익명 로그인 */
export async function ensureAnonUser() {
  await delay();
  return mockAnonLogin();
}

export async function getMyOrnament(treeId: string): Promise<Ornament | null> {
  await delay();
  const d = db();
  return d.ornaments.find((o) => o.tree_id === treeId && o.author_id === d.anon_session) ?? null;
}

export type OrnamentForm = {
  authorNickname: string;
  questionKey: QuestionKey;
  answer: string;
  cupidStamp: boolean;
  isSecret: boolean;
};

export async function saveOrnament(treeId: string, form: OrnamentForm, existingId?: string) {
  await delay();
  const d = db();
  const answer = form.answer.trim();
  if (!form.authorNickname.trim()) throw new Error("닉네임을 적어주세요");
  if (!answer) throw new Error("답을 적어주세요");
  if (answer.length > 300) throw new Error("300자까지 쓸 수 있어요");
  const values = {
    author_nickname: form.authorNickname.trim().slice(0, 20),
    question_key: form.questionKey,
    answer: maskPII(answer), // TODO(DB): 서버 검수에서 처리
    cupid_stamp: form.cupidStamp,
    is_secret: form.isSecret,
    // TODO(DB): 실제로는 서버 AI 검수가 moderation_status 를 바꾼다 (pending → approved/rejected)
    moderation_status: isAbusive(answer) ? ("rejected" as const) : ("approved" as const),
  };
  if (existingId) {
    const o = d.ornaments.find((x) => x.id === existingId && x.author_id === d.anon_session);
    if (!o) throw new Error("글을 찾을 수 없어요");
    Object.assign(o, values);
  } else {
    d.ornaments.push({
      id: uid(),
      tree_id: treeId,
      author_id: d.anon_session!,
      created_at: nowIso(),
      ...values,
    });
  }
  save();
}

export async function deleteOrnament(id: string) {
  await delay();
  const d = db();
  d.ornaments = d.ornaments.filter((o) => !(o.id === id && o.author_id === d.anon_session));
  save();
}
