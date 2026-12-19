/**
 * /tree (내 트리) 데이터 (Supabase, 브라우저 클라이언트).
 *
 *  - 내 트리:       trees (없으면 처음 들어올 때 만든다. RLS: 카카오 로그인 사용자만)
 *  - 봉인 중 개수:  rpc("my_ornament_count")   ← 개봉 전에는 내용 조회 금지 (도메인 규칙)
 *  - 개봉 후 글:    ornaments (RLS 가 개봉 후 approved 만 돌려줌)
 *  - 심었는지:      planted_trees + forest_ornaments
 *  - 간직 선택·고마워요: trees.keep_choice / trees.thanks_message (주인만 수정)
 *  - 숲에 공개 스위치: 끄면 planted_trees 삭제(거두기), 다시 켜면 마지막 설정으로 다시 심기.
 *                   마지막 설정은 이 기기에 저장한다 (다른 기기에서는 /plant 에서 다시 고른다)
 *  - 키워드:        planted_trees.keywords. 심기 전에는 화면에서 임시 계산 (규칙 기반)
 *  - TODO: 고마워요 메시지를 친구에게 알리는 방법은 아직 없다 (trees.thanks_message 에 저장만)
 */
import { extractKeywords } from "@/lib/ai";
import { getMyState, treeState, type MyTreeRow, type TreeState } from "@/lib/my-state";
import { QUESTIONS } from "@/lib/questions";
import type { Phase } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/client";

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
const supabase = () => createClient();
const TREE_COLUMNS = "id, slug, keep_choice, thanks_message, ever_planted";

/** 처음 들어오면 트리를 만든다 (1인 1트리) */
async function createMyTree(userId: string): Promise<MyTreeRow> {
  const db = supabase();
  const ins = await db.from("trees").insert({ owner_id: userId }).select(TREE_COLUMNS).single();
  if (!ins.error) return ins.data;
  // 동시에 두 번 만들려 한 경우 이미 있는 트리를 쓴다
  const again = await db.from("trees").select(TREE_COLUMNS).eq("owner_id", userId).single();
  if (again.error) throw ins.error;
  return again.data;
}

export async function getMyTree(): Promise<MyTree | null> {
  const db = supabase();
  const s = await getMyState();
  if (!s.userId) return null;
  const tree = s.tree ?? (await createMyTree(s.userId));
  const state = treeState(s.phase, tree, s.planted);

  const { data: profile } = await db
    .from("profiles")
    .select("nickname")
    .eq("id", s.userId)
    .maybeSingle();
  const base = {
    treeId: tree.id,
    slug: tree.slug,
    nickname: profile?.nickname ?? "솔로",
    state,
    phase: s.phase,
    hasMatches: s.hasMatches,
    thanksMessage: tree.thanks_message,
  };

  if (state === "sealed") {
    const { data: count, error } = await db.rpc("my_ornament_count");
    if (error) throw error;
    return { ...base, count, ornaments: [], keywords: [], planted: null, report: null };
  }

  const [orn, planted] = await Promise.all([
    db
      .from("ornaments")
      .select("id, question_key, answer, author_nickname, cupid_stamp, is_secret")
      .eq("tree_id", tree.id)
      .order("created_at"),
    db
      .from("planted_trees")
      .select("keywords, forest_ornaments(ornament_id)")
      .eq("tree_id", tree.id)
      .maybeSingle(),
  ]);
  if (orn.error) throw orn.error;
  if (planted.error) throw planted.error;

  const ornaments: OrnamentView[] = orn.data.map((o) => ({
    id: o.id,
    question: questionText(o.question_key),
    answer: o.answer,
    author: o.author_nickname,
    cupidStamp: o.cupid_stamp,
    isSecret: o.is_secret,
  }));
  const p = planted.data;
  const pickedIds = new Set(p?.forest_ornaments.map((f) => f.ornament_id) ?? []);

  let report: MyTree["report"] = null;
  if (state === "memory" && (p || tree.ever_planted)) {
    const [stars, matches, messages] = await Promise.all([
      db.from("stars").select("to_tree", { count: "exact", head: true }).eq("from_user", s.userId),
      db.from("matches").select("id", { count: "exact", head: true }),
      db.from("messages").select("id", { count: "exact", head: true }),
    ]);
    report = {
      starsGiven: stars.count ?? 0,
      matches: matches.count ?? 0,
      messages: messages.count ?? 0,
    };
  }

  return {
    ...base,
    count: ornaments.length,
    ornaments,
    keywords: p?.keywords.length
      ? p.keywords
      : ornaments.length
        ? extractKeywords(ornaments.map((o) => o.answer))
        : [],
    planted: p
      ? { keywords: p.keywords, ornaments: ornaments.filter((o) => pickedIds.has(o.id)) }
      : null,
    report,
  };
}

async function myTreeId() {
  const s = await getMyState();
  if (!s.tree) throw new Error("트리가 없어요");
  return s.tree.id;
}

/** T-03 "추억으로 간직" */
export async function chooseKeep() {
  const id = await myTreeId();
  const { error } = await supabase().from("trees").update({ keep_choice: true }).eq("id", id);
  if (error) throw error;
}

/** 글을 써준 친구들에게 고마워요. 돌려주는 값 = 글 쓴 친구 수 */
export async function sendThanks(message: string) {
  const msg = message.trim().slice(0, 200);
  if (!msg) throw new Error("메시지를 적어주세요");
  const db = supabase();
  const id = await myTreeId();
  const { error } = await db.from("trees").update({ thanks_message: msg }).eq("id", id);
  if (error) throw error;
  const { data } = await db.from("ornaments").select("author_id").eq("tree_id", id);
  return new Set((data ?? []).map((o) => o.author_id)).size;
}

type LastPlant = {
  age_band: string;
  region: string;
  seeking_gender: string;
  keywords: string[];
  picked: string[];
};
const lastPlantKey = (treeId: string) => `sosol-last-plant:${treeId}`;

/** G-01 숲에 공개 끄기(나무 거두기): 숲에서 빠지고 소장 모드로 (대화방은 유지). 다시 켤 수 있게 설정을 기억한다 */
export async function withdrawTree() {
  const db = supabase();
  const id = await myTreeId();
  const { data: p } = await db
    .from("planted_trees")
    .select("age_band, region, seeking_gender, keywords, forest_ornaments(ornament_id)")
    .eq("tree_id", id)
    .maybeSingle();
  if (p) {
    const last: LastPlant = {
      age_band: p.age_band,
      region: p.region,
      seeking_gender: p.seeking_gender,
      keywords: p.keywords,
      picked: p.forest_ornaments.map((f) => f.ornament_id),
    };
    try {
      localStorage.setItem(lastPlantKey(id), JSON.stringify(last));
    } catch {
      // 무시
    }
  }
  // forest_ornaments 는 planted_trees 를 지우면 같이 지워진다 (on delete cascade)
  const del = await db.from("planted_trees").delete().eq("tree_id", id);
  if (del.error) throw del.error;
  const up = await db.from("trees").update({ keep_choice: true }).eq("id", id);
  if (up.error) throw up.error;
}

/**
 * K-01 숲에 공개 켜기: 전에 심었던 설정으로 다시 심는다.
 * 이 기기에 전에 심은 기록이 없으면 false (화면이 /plant 로 보낸다).
 */
export async function replantTree(): Promise<boolean> {
  const db = supabase();
  const id = await myTreeId();
  let last: LastPlant | null = null;
  try {
    last = JSON.parse(localStorage.getItem(lastPlantKey(id)) ?? "null");
  } catch {
    // 무시
  }
  if (!last) return false;
  const ins = await db.from("planted_trees").insert({
    tree_id: id,
    age_band: last.age_band,
    region: last.region,
    seeking_gender: last.seeking_gender,
    keywords: last.keywords,
  });
  if (ins.error) {
    if (ins.error.message.includes("row-level security"))
      throw new Error("지금은 숲에 심을 수 없어요 (숲이 열린 동안, 본인인증 후 가능)");
    throw ins.error;
  }
  if (last.picked.length) {
    const fo = await db
      .from("forest_ornaments")
      .insert(last.picked.map((ornament_id) => ({ tree_id: id, ornament_id })));
    if (fo.error) throw fo.error;
  }
  return true;
}

/** 개봉 후 "다 읽었음" 표시 (이 기기에만 저장) */
export const readAllKey = (treeId: string) => `sosol-read-all:${treeId}`;
