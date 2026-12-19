/**
 * /t/[slug] (친구가 쓰는 롤링페이퍼) 데이터 (Supabase, 브라우저 클라이언트).
 *
 *  - 트리 찾기:  trees + profiles(nickname)  (링크로 들어온 친구도 볼 수 있게 공개)
 *  - 친구 로그인: 가입 없이 익명 로그인 (signInAnonymously). 카카오로 로그인한 사람은 그 계정으로 쓴다.
 *  - 내 글:      ornaments (RLS: 작성자 본인만 읽기, 작성 기간에만 쓰기·고치기·지우기, 내 트리에는 못 씀)
 *  - 검수:       저장 후 서버가 규칙 기반으로 승인/거절 (actions.ts). 트리 주인은 개봉 후 승인된 글만 본다.
 *  - 연락처·이메일·학교·회사명은 저장 전에 가린다.
 */
import { maskPII } from "@/lib/ai";
import type { QuestionKey } from "@/lib/questions";
import { canWrite } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/client";
import { ornamentInput } from "@/lib/validation";
import type { Database } from "@/types/database";
import { moderateOrnament } from "./actions";

export type Ornament = Database["public"]["Tables"]["ornaments"]["Row"];

export type TreeInfo = {
  treeId: string;
  ownerNickname: string;
  isMine: boolean;
  canWrite: boolean;
};

const supabase = () => createClient();

export async function getTree(slug: string): Promise<TreeInfo | null> {
  const db = supabase();
  const [{ data: t, error }, { data: auth }] = await Promise.all([
    db.from("trees").select("id, owner_id, profiles(nickname)").eq("slug", slug).maybeSingle(),
    db.auth.getUser(),
  ]);
  if (error) throw error;
  if (!t) return null;
  return {
    treeId: t.id,
    ownerNickname: t.profiles?.nickname ?? "친구",
    isMine: t.owner_id === auth.user?.id,
    canWrite: canWrite(),
  };
}

/** 친구는 가입 없이 익명 로그인. 이미 로그인(카카오·익명)했으면 그대로 쓴다 */
export async function ensureAnonUser() {
  const db = supabase();
  const { data } = await db.auth.getUser();
  if (data.user) return data.user;
  const res = await db.auth.signInAnonymously();
  if (res.error) throw res.error;
  return res.data.user;
}

/** 개발용: 내 트리에 친구로 써보기 (로그아웃 후 익명으로 다시 들어온다) */
export async function switchToAnonForDev() {
  await supabase().auth.signOut();
}

export async function getMyOrnament(treeId: string): Promise<Ornament | null> {
  const db = supabase();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return null;
  const { data, error } = await db
    .from("ornaments")
    .select("*")
    .eq("tree_id", treeId)
    .eq("author_id", auth.user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type OrnamentForm = {
  authorNickname: string;
  questionKey: QuestionKey;
  answer: string;
  cupidStamp: boolean;
  isSecret: boolean;
};

export async function saveOrnament(treeId: string, form: OrnamentForm, existingId?: string) {
  if (!form.authorNickname.trim()) throw new Error("닉네임을 적어주세요");
  if (!form.answer.trim()) throw new Error("답을 적어주세요");
  const parsed = ornamentInput.omit({ treeSlug: true }).safeParse(form);
  if (!parsed.success) throw new Error("입력을 다시 확인해 주세요 (답은 300자까지)");
  const v = parsed.data;
  const values = {
    author_nickname: v.authorNickname,
    question_key: v.questionKey,
    answer: maskPII(v.answer),
    cupid_stamp: v.cupidStamp,
    is_secret: v.isSecret,
  };

  const db = supabase();
  let id = existingId;
  if (id) {
    const { error } = await db.from("ornaments").update(values).eq("id", id);
    if (error) throw new Error(friendly(error.message));
  } else {
    const { data, error } = await db
      .from("ornaments")
      .insert({ tree_id: treeId, ...values })
      .select("id")
      .single();
    if (error) throw new Error(friendly(error.message));
    id = data.id;
  }
  const status = await moderateOrnament(id);
  if (status === "rejected")
    throw new Error("부적절한 표현이 있어서 친구에게 전달되지 않아요. 고쳐서 다시 걸어주세요");
}

export async function deleteOrnament(id: string) {
  const { error } = await supabase().from("ornaments").delete().eq("id", id);
  if (error) throw new Error(friendly(error.message));
}

/** RLS 에 막혔을 때 보여줄 말 (작성 기간이 끝났거나 내 트리인 경우) */
function friendly(msg: string) {
  return msg.includes("row-level security")
    ? "지금은 글을 쓰거나 고칠 수 없어요 (작성 기간이 끝났거나 내 트리예요)"
    : "저장하지 못했어요. 잠시 후 다시 시도해 주세요";
}
