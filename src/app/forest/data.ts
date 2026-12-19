/**
 * /forest 데이터. 지금은 가짜 DB(@/lib/mock), DB 연동 때 이 파일 안만 바꾸면 된다.
 *
 * TODO(DB) 바꿀 때 참고:
 *  - 숲의 나무:  supabase.from("planted_trees").select("tree_id, age_band, region, seeking_gender, keywords, trees(owner_id, profiles(nickname)), forest_ornaments(ornaments(question_key, answer))")
 *                (RLS: 숲이 열린 동안만. 오너먼트 개수·받은 별 개수는 화면에 보여주지 않는다)
 *  - 나무 성별:  user_verifications 는 본인만 읽을 수 있다 → 숲 필터용 성별은 planted_trees 에 컬럼 추가 필요 (TODO)
 *  - 내가 단 별: supabase.from("stars").select("to_tree")   (RLS: 보낸 사람만)
 *  - 별 달기:    supabase.from("stars").insert({ to_tree })  → 서로 달면 트리거가 matches 생성
 *  - 하루 남은 별: daily_star_limit() - 오늘 보낸 수
 *  - 다른 사람 위치: Supabase Realtime (Presence / Broadcast) — 지금은 가짜 봇 3명
 *  - 나무 위치·모양: DB 에 저장하지 않고 tree_id 로 계산한다 (treePosition)
 */
import { QUESTIONS } from "@/lib/questions";
import { KEYWORDS, treeStyle, type TreeStyle } from "@/lib/mock/ai";
import { db, delay, nicknameOf, nowIso, save, type AgeBand, type Gender } from "@/lib/mock/db";
import { myState, type TreeState } from "@/lib/mock/state";
import type { Phase } from "@/lib/schedule";

export const MAP_W = 2400;
export const MAP_H = 1600;
export const STAR_LIMIT = 5; // DB: daily_star_limit()

export type ForestTree = {
  treeId: string;
  ownerId: string;
  nickname: string;
  mine: boolean;
  keywords: string[];
  ageBand: AgeBand;
  region: string;
  gender: Gender | null;
  starred: boolean;
  ornaments: { question: string; answer: string }[];
  x: number;
  y: number;
  style: TreeStyle;
};

export type ForestData = {
  state: TreeState;
  phase: Phase;
  me: { id: string; nickname: string };
  seeking: "male" | "female" | "any";
  trees: ForestTree[];
  starsLeft: number;
  keywordList: string[];
};

/** tree_id 로 정해지는 위치 (가운데 입구 광장과 길은 비워둠) */
export function treePosition(treeId: string) {
  let h = 2166136261;
  for (const c of treeId) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rand = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) % 10000) / 10000;
  for (let i = 0; i < 50; i++) {
    const x = 200 + Math.round(rand() * (MAP_W - 400));
    const y = 200 + Math.round(rand() * (MAP_H - 400));
    const inPlaza = Math.abs(x - MAP_W / 2) < 260 && Math.abs(y - MAP_H / 2) < 210;
    const onPath = Math.abs(x - MAP_W / 2) < 80 || Math.abs(y - MAP_H / 2) < 80;
    if (!inPlaza && !onPath) return { x, y };
  }
  return { x: 300, y: 300 };
}

const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const qText = (k: string) => QUESTIONS.find((q) => q.key === k)?.text ?? "";

export async function getForest(): Promise<ForestData> {
  await delay();
  const d = db();
  const meId = d.session!;
  const { state, phase } = myState();
  const myTree = d.trees.find((t) => t.owner_id === meId);
  const myPlanted = myTree ? d.planted_trees.find((p) => p.tree_id === myTree.id) : undefined;
  const myStars = new Set(d.stars.filter((s) => s.from_user === meId).map((s) => s.to_tree));
  const trees: ForestTree[] = d.planted_trees.map((p) => {
    const t = d.trees.find((x) => x.id === p.tree_id)!;
    const picked = new Set(
      d.forest_ornaments.filter((f) => f.tree_id === p.tree_id).map((f) => f.ornament_id),
    );
    return {
      treeId: p.tree_id,
      ownerId: t.owner_id,
      nickname: nicknameOf(t.owner_id),
      mine: t.owner_id === meId,
      keywords: p.keywords,
      ageBand: p.age_band,
      region: p.region,
      gender: d.user_verifications.find((v) => v.user_id === t.owner_id)?.gender ?? null,
      starred: myStars.has(p.tree_id),
      ornaments: d.ornaments
        .filter((o) => picked.has(o.id) && o.moderation_status === "approved" && !o.is_secret)
        .map((o) => ({ question: qText(o.question_key), answer: o.answer })),
      ...treePosition(p.tree_id),
      style: treeStyle(p.keywords),
    };
  });
  const sentToday = d.stars.filter(
    (s) => s.from_user === meId && s.created_at.slice(0, 10) === today(),
  ).length;
  return {
    state,
    phase,
    me: { id: meId, nickname: nicknameOf(meId) },
    seeking: myPlanted?.seeking_gender ?? "any",
    trees,
    starsLeft: STAR_LIMIT - sentToday,
    keywordList: Object.keys(KEYWORDS),
  };
}

/** K-02 숲 입구에 보여줄 나무 수 */
export async function getForestCount() {
  await delay();
  return db().planted_trees.length + 1219; // 가짜 숫자
}

/** 별 달기. 서로 달면 매칭 (DB 에서는 트리거가 처리) */
export async function giveStar(
  toTree: string,
): Promise<{ matched: boolean; matchId?: string; remaining: number }> {
  await delay();
  const d = db();
  const me = d.session!;
  const target = d.trees.find((t) => t.id === toTree);
  if (!target) throw new Error("나무를 찾을 수 없어요");
  if (target.owner_id === me) throw new Error("내 나무에는 별을 달 수 없어요");
  if (d.stars.some((s) => s.from_user === me && s.to_tree === toTree))
    throw new Error("이미 별을 달았어요");
  const sent = d.stars.filter(
    (s) => s.from_user === me && s.created_at.slice(0, 10) === today(),
  ).length;
  if (sent >= STAR_LIMIT) throw new Error("오늘 별을 다 썼어요");
  d.stars.push({ from_user: me, to_tree: toTree, created_at: nowIso() });
  const myTree = d.trees.find((t) => t.owner_id === me);
  let matchId: string | undefined;
  if (myTree && d.stars.some((s) => s.from_user === target.owner_id && s.to_tree === myTree.id)) {
    const [a, b] = [me, target.owner_id].sort();
    let m = d.matches.find((x) => x.user_a === a && x.user_b === b);
    if (!m) {
      m = { id: crypto.randomUUID(), user_a: a, user_b: b, created_at: nowIso() };
      d.matches.push(m);
    }
    matchId = m.id;
  }
  save();
  return { matched: !!matchId, matchId, remaining: STAR_LIMIT - sent - 1 };
}
