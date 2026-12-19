/**
 * /tree (내 트리) 데이터. 지금은 가짜 DB(@/lib/mock), DB 연동 때 이 파일 안만 바꾸면 된다.
 *
 * TODO(DB) 바꿀 때 참고:
 *  - 내 트리:       supabase.from("trees").select("id, slug").eq("owner_id", user.id).maybeSingle()  (없으면 insert)
 *  - 봉인 중 개수:  supabase.rpc("my_ornament_count")   ← 개봉 전에는 내용 조회 금지 (도메인 규칙)
 *  - 개봉 후 글:    supabase.from("ornaments").select("*").eq("tree_id", treeId)  (RLS 가 approved 만 돌려줌)
 *  - 심었는지:      supabase.from("planted_trees").select("*, forest_ornaments(ornament_id)").eq("tree_id", treeId).maybeSingle()
 *  - 나무 거두기:   supabase.from("planted_trees").delete().eq("tree_id", treeId)
 *  - 숲에 공개 스위치: 끄면 거두기, 다시 켜면 마지막 설정으로 다시 심기. 지금은 마지막 설정을 이 기기에 저장한다.
 *                   DB 에서는 행을 지우는 대신 숨김 컬럼(예: planted_trees.hidden)을 두는 편이 간단하다 → 마이그레이션 필요
 *  - 키워드:        planted_trees.keywords (서버 AI 가 채움). 심기 전에는 화면에서 임시 계산
 *  - 스키마에 없는 것: keep_choice(간직 선택), thanks_message(고마워요), ever_planted(숲 리포트) → 마이그레이션 필요
 */
import { QUESTIONS } from "@/lib/questions";
import type { Phase } from "@/lib/schedule";
import { extractKeywords } from "@/lib/mock/ai";
import { db, delay, nicknameOf, save } from "@/lib/mock/db";
import { myState, type TreeState } from "@/lib/mock/state";

export type OrnamentView = {
  id: string;
  question: string;
  answer: string;
  author: string;
  cupidStamp: boolean;
  isSecret: boolean;
};

export type MyTree = {
  treeId: string;
  slug: string;
  nickname: string;
  state: TreeState;
  phase: Phase;
  hasMatches: boolean;
  /** 봉인 중에는 개수만 */
  count: number;
  /** 개봉 후에만 채워짐 */
  ornaments: OrnamentView[];
  keywords: string[];
  thanksMessage: string | null;
  planted: { keywords: string[]; ornaments: OrnamentView[] } | null;
  report: { starsGiven: number; matches: number; messages: number } | null;
};

const questionText = (key: string) => QUESTIONS.find((q) => q.key === key)?.text ?? "";

export async function getMyTree(): Promise<MyTree | null> {
  await delay();
  const d = db();
  const me = d.session;
  if (!me) return null;
  const tree = d.trees.find((t) => t.owner_id === me);
  if (!tree) return null;
  const { state, phase, hasMatches } = myState();
  const visible = d.ornaments.filter(
    (o) => o.tree_id === tree.id && o.moderation_status !== "rejected",
  );
  const base = {
    treeId: tree.id,
    slug: tree.slug,
    nickname: nicknameOf(me),
    state,
    phase,
    hasMatches,
    count: visible.length,
    thanksMessage: tree.thanks_message ?? null,
  };
  if (state === "sealed")
    return { ...base, ornaments: [], keywords: [], planted: null, report: null };

  const approved = visible.filter((o) => o.moderation_status === "approved");
  const ornaments: OrnamentView[] = approved.map((o) => ({
    id: o.id,
    question: questionText(o.question_key),
    answer: o.answer,
    author: o.author_nickname,
    cupidStamp: o.cupid_stamp,
    isSecret: o.is_secret,
  }));
  const p = d.planted_trees.find((x) => x.tree_id === tree.id);
  const pickedIds = new Set(
    d.forest_ornaments.filter((f) => f.tree_id === tree.id).map((f) => f.ornament_id),
  );
  let report: MyTree["report"] = null;
  if (state === "memory" && (p || tree.ever_planted)) {
    const mm = d.matches.filter((m) => m.user_a === me || m.user_b === me);
    report = {
      starsGiven: d.stars.filter((s) => s.from_user === me).length,
      matches: mm.length,
      messages: d.messages.filter((m) => mm.some((x) => x.id === m.match_id)).length,
    };
  }
  return {
    ...base,
    ornaments,
    keywords:
      p?.keywords ?? (approved.length ? extractKeywords(approved.map((o) => o.answer)) : []),
    planted: p
      ? { keywords: p.keywords, ornaments: ornaments.filter((o) => pickedIds.has(o.id)) }
      : null,
    report,
  };
}

/** T-03 "추억으로 간직" (TODO(DB): trees.keep_choice 컬럼 필요) */
export async function chooseKeep() {
  await delay();
  const d = db();
  const t = d.trees.find((x) => x.owner_id === d.session);
  if (t) t.keep_choice = true;
  save();
}

/** 글을 써준 친구들에게 고마워요 (TODO(DB): 저장 위치 + 알림 방식 결정 필요) */
export async function sendThanks(message: string) {
  await delay();
  const msg = message.trim().slice(0, 200);
  if (!msg) throw new Error("메시지를 적어주세요");
  const d = db();
  const t = d.trees.find((x) => x.owner_id === d.session);
  if (!t) throw new Error("트리가 없어요");
  t.thanks_message = msg;
  save();
  return new Set(d.ornaments.filter((o) => o.tree_id === t.id).map((o) => o.author_id)).size;
}

/** G-01 숲에 공개 끄기(나무 거두기): 숲에서 빠지고 소장 모드로 (대화방은 유지). 다시 켤 수 있게 설정을 기억한다 */
export async function withdrawTree() {
  await delay();
  const d = db();
  const t = d.trees.find((x) => x.owner_id === d.session);
  if (!t) return;
  const planted = d.planted_trees.find((p) => p.tree_id === t.id);
  if (planted) {
    const picked = d.forest_ornaments.filter((f) => f.tree_id === t.id).map((f) => f.ornament_id);
    try {
      localStorage.setItem(lastPlantKey(t.id), JSON.stringify({ planted, picked }));
    } catch {
      // 무시
    }
  }
  d.planted_trees = d.planted_trees.filter((p) => p.tree_id !== t.id);
  d.forest_ornaments = d.forest_ornaments.filter((f) => f.tree_id !== t.id);
  t.keep_choice = true;
  save();
}

/**
 * K-01 숲에 공개 켜기: 전에 심었던 설정으로 다시 심는다.
 * 전에 심은 적이 없으면 false (화면이 /plant 로 보낸다).
 */
export async function replantTree(): Promise<boolean> {
  await delay();
  const d = db();
  const t = d.trees.find((x) => x.owner_id === d.session);
  if (!t) return false;
  let last: { planted: (typeof d.planted_trees)[number]; picked: string[] } | null = null;
  try {
    last = JSON.parse(localStorage.getItem(lastPlantKey(t.id)) ?? "null");
  } catch {
    // 무시
  }
  if (!last) return false;
  d.planted_trees = d.planted_trees.filter((p) => p.tree_id !== t.id);
  d.planted_trees.push({ ...last.planted, tree_id: t.id });
  d.forest_ornaments = d.forest_ornaments.filter((f) => f.tree_id !== t.id);
  last.picked.forEach((ornament_id) => d.forest_ornaments.push({ tree_id: t.id, ornament_id }));
  t.ever_planted = true;
  save();
  return true;
}

const lastPlantKey = (treeId: string) => `sosol-last-plant:${treeId}`;

/** 개봉 후 "다 읽었음" 표시 (이 기기에만 저장) */
export const readAllKey = (treeId: string) => `sosol-read-all:${treeId}`;
