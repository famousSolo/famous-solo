/**
 * 지금 날짜 단계와 "내 트리" 상태 (화면설계도의 상태표). 브라우저(클라이언트 컴포넌트)에서 쓴다.
 *
 * 날짜 단계는 src/lib/schedule.ts(getPhase).
 * 체험 계정은 항상 "이브 자정 이후"(forest)다. DB 도 체험 계정에게는 개봉·숲을 열어 준다 (demo_mode 마이그레이션).
 */
import { createClient } from "@/lib/supabase/client";
import { getPhase, type Phase } from "@/lib/schedule";

/** 체험 계정으로 로그인했다는 표시 (화면 쪽 단계용. 권한은 DB 가 따로 확인한다) */
const DEMO_KEY = "sosol-demo";

export function currentPhase(): Phase {
  if (isDemoSession()) return "forest";
  return getPhase();
}

export function isDemoSession() {
  try {
    return window.localStorage.getItem(DEMO_KEY) === "1";
  } catch {
    return false;
  }
}

export function setDemoSession(on: boolean) {
  try {
    if (on) window.localStorage.setItem(DEMO_KEY, "1");
    else window.localStorage.removeItem(DEMO_KEY);
  } catch {
    // 무시
  }
}

export const isUnsealedPhase = (p: Phase) => p === "forest" || p === "closed";

/**
 * none: 트리 없음 / sealed: 봉인(작성 기간·대기실) / unopened: 개봉 후 아직 선택 안 함
 * keep: 추억으로 간직 / public: 숲에 심음 / memory: 숲 닫힘
 */
export type TreeState = "none" | "sealed" | "unopened" | "keep" | "public" | "memory";

export type MyTreeRow = {
  id: string;
  slug: string;
  keep_choice: boolean;
  thanks_message: string | null;
  ever_planted: boolean;
};

export type MyState = {
  userId: string | null;
  tree: MyTreeRow | null;
  planted: boolean;
  state: TreeState;
  phase: Phase;
  hasMatches: boolean;
};

export function treeState(phase: Phase, tree: MyTreeRow | null, planted: boolean): TreeState {
  if (!tree) return "none";
  if (phase === "before" || phase === "writing" || phase === "waiting") return "sealed";
  if (phase === "closed") return "memory";
  if (planted) return "public";
  if (tree.keep_choice) return "keep";
  return "unopened";
}

/** 로그인한 카카오(또는 체험) 사용자의 상태. 로그인 안 했거나 익명 친구면 state = "none" */
export async function getMyState(): Promise<MyState> {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  // 체험 표시는 실제 로그인한 계정 기준으로 맞춘다 (익명 체험 계정은 DB 에 물어본다)
  const demo = user?.is_anonymous
    ? (await supabase.rpc("am_i_demo")).data === true
    : user?.app_metadata?.demo === true;
  setDemoSession(demo);
  const phase = currentPhase();
  if (!user || (user.is_anonymous && !demo))
    return { userId: null, tree: null, planted: false, state: "none", phase, hasMatches: false };

  const [tree, matches] = await Promise.all([
    supabase
      .from("trees")
      .select("id, slug, keep_choice, thanks_message, ever_planted")
      .eq("owner_id", user.id)
      .maybeSingle(),
    supabase.from("matches").select("id", { count: "exact", head: true }),
  ]);
  if (tree.error) throw tree.error;
  let planted = false;
  if (tree.data) {
    const p = await supabase
      .from("planted_trees")
      .select("tree_id", { count: "exact", head: true })
      .eq("tree_id", tree.data.id);
    planted = (p.count ?? 0) > 0;
  }
  return {
    userId: user.id,
    tree: tree.data,
    planted,
    state: treeState(phase, tree.data, planted),
    phase,
    hasMatches: (matches.count ?? 0) > 0,
  };
}
