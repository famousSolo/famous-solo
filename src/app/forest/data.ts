/**
 * /forest 데이터 (Supabase, 브라우저 클라이언트).
 *
 *  - 숲의 나무:  planted_trees + trees/profiles(닉네임) + forest_ornaments/ornaments(숲에 건 글)
 *               (RLS: 숲이 열린 동안만. 오너먼트 개수·받은 별 개수는 화면에 보여주지 않는다)
 *  - 나무 성별:  planted_trees.gender (심을 때 DB 가 본인인증 값으로 채움)
 *  - 내가 단 별: stars (RLS: 보낸 사람만)
 *  - 별 달기:    stars insert → 서로 달면 트리거가 matches 생성
 *  - 하루 남은 별: daily_star_limit() - 오늘(KST) 보낸 수
 *  - 다른 사람 위치: 아직 가짜 봇 3명 (TODO: Supabase Realtime Presence / Broadcast)
 *  - 나무 위치·모양: DB 에 저장하지 않고 tree_id 로 계산한다 (treePosition)
 */
import { KEYWORDS, treeStyle, type TreeStyle } from "@/lib/ai";
import { getMyState, type TreeState } from "@/lib/my-state";
import { QUESTIONS } from "@/lib/questions";
import type { Phase } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/client";
import type { AgeBand, Gender } from "@/lib/types";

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

/** 오늘 날짜 (KST, YYYY-MM-DD) */
const kstDay = (d: Date) => new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
const qText = (k: string) => QUESTIONS.find((q) => q.key === k)?.text ?? "";
const supabase = () => createClient();

async function starsSentToday(userId: string) {
  const { data, error } = await supabase()
    .from("stars")
    .select("created_at")
    .eq("from_user", userId);
  if (error) throw error;
  const today = kstDay(new Date());
  return data.filter((s) => kstDay(new Date(s.created_at)) === today).length;
}

export async function getForest(): Promise<ForestData> {
  const db = supabase();
  const s = await getMyState();
  if (!s.userId) throw new Error("로그인이 필요해요");
  const { data: profile } = await db
    .from("profiles")
    .select("nickname")
    .eq("id", s.userId)
    .maybeSingle();
  const base = {
    state: s.state,
    phase: s.phase,
    me: { id: s.userId, nickname: profile?.nickname ?? "솔로" },
    keywordList: Object.keys(KEYWORDS),
  };
  // 숲에 들어갈 수 없으면 나무를 불러오지 않는다 (입구 화면만)
  if (s.phase !== "forest" || s.state !== "public")
    return { ...base, seeking: "any", trees: [], starsLeft: 0 };

  const [planted, stars, sent] = await Promise.all([
    db
      .from("planted_trees")
      .select(
        "tree_id, age_band, region, gender, seeking_gender, keywords, trees(owner_id, profiles(nickname)), forest_ornaments(ornaments(question_key, answer))",
      ),
    db.from("stars").select("to_tree").eq("from_user", s.userId),
    starsSentToday(s.userId),
  ]);
  if (planted.error) throw planted.error;
  if (stars.error) throw stars.error;
  const myStars = new Set(stars.data.map((x) => x.to_tree));
  const mine = planted.data.find((p) => p.trees?.owner_id === s.userId);

  const trees: ForestTree[] = planted.data.map((p) => ({
    treeId: p.tree_id,
    ownerId: p.trees?.owner_id ?? "",
    nickname: p.trees?.profiles?.nickname ?? "솔로",
    mine: p.trees?.owner_id === s.userId,
    keywords: p.keywords,
    ageBand: p.age_band as AgeBand,
    region: p.region,
    gender: (p.gender as Gender | null) ?? null,
    starred: myStars.has(p.tree_id),
    ornaments: p.forest_ornaments
      .map((f) => f.ornaments)
      .filter((o) => o !== null)
      .map((o) => ({ question: qText(o.question_key), answer: o.answer })),
    ...treePosition(p.tree_id),
    style: treeStyle(p.keywords),
  }));

  return {
    ...base,
    seeking: (mine?.seeking_gender as ForestData["seeking"]) ?? "any",
    trees,
    starsLeft: Math.max(0, STAR_LIMIT - sent),
  };
}

/** K-02 숲 입구에 보여줄 나무 수 */
export async function getForestCount() {
  const { count, error } = await supabase()
    .from("planted_trees")
    .select("tree_id", { count: "exact", head: true });
  if (error) throw error;
  return count ?? 0;
}

/** 별 달기. 서로 달면 매칭 (DB 트리거가 matches 를 만든다) */
export async function giveStar(
  toTree: string,
): Promise<{ matched: boolean; matchId?: string; remaining: number }> {
  const db = supabase();
  const { data: auth } = await db.auth.getUser();
  const me = auth.user?.id;
  if (!me) throw new Error("로그인이 필요해요");

  const { error } = await db.from("stars").insert({ to_tree: toTree });
  if (error) {
    if (error.code === "23505") throw new Error("이미 별을 달았어요");
    if (error.message.includes("row-level security")) {
      const sent = await starsSentToday(me);
      if (sent >= STAR_LIMIT) throw new Error("오늘 별을 다 썼어요");
      throw new Error("이 나무에는 별을 달 수 없어요");
    }
    throw error;
  }

  // 상대 주인과의 매칭이 생겼는지 확인 (user_a < user_b 순서로 저장됨)
  const { data: t } = await db.from("trees").select("owner_id").eq("id", toTree).maybeSingle();
  let matchId: string | undefined;
  if (t) {
    const [a, b] = [me, t.owner_id].sort();
    const { data: m } = await db
      .from("matches")
      .select("id")
      .eq("user_a", a)
      .eq("user_b", b)
      .maybeSingle();
    matchId = m?.id;
  }
  const remaining = Math.max(0, STAR_LIMIT - (await starsSentToday(me)));
  return { matched: !!matchId, matchId, remaining };
}
