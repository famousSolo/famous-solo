/**
 * 지금 날짜 단계와 "내 트리" 상태 (화면설계도의 상태표).
 * 단계는 팀의 src/lib/schedule.ts(getPhase)를 그대로 쓰고, 개발 중에만 DevPhase 버튼으로 바꿔볼 수 있다.
 */
import { getPhase, type Phase } from "@/lib/schedule";
import { db } from "./db";

const OVERRIDE_KEY = "sosol-mock-phase";

export function currentPhase(): Phase {
  try {
    const o = window.localStorage.getItem(OVERRIDE_KEY) as Phase | null;
    if (o) return o;
  } catch {
    // 무시
  }
  return getPhase();
}

export function setPhaseOverride(p: Phase | null) {
  try {
    if (p) window.localStorage.setItem(OVERRIDE_KEY, p);
    else window.localStorage.removeItem(OVERRIDE_KEY);
  } catch {
    // 무시
  }
}

/**
 * none: 트리 없음 / sealed: 봉인(작성 기간·대기실) / unopened: 개봉 후 아직 선택 안 함
 * keep: 추억으로 간직 / public: 숲에 심음 / memory: 숲 닫힘
 */
export type TreeState = "none" | "sealed" | "unopened" | "keep" | "public" | "memory";

export function myState(): { state: TreeState; phase: Phase; hasMatches: boolean } {
  const d = db();
  const phase = currentPhase();
  const me = d.session;
  const tree = d.trees.find((t) => t.owner_id === me);
  const planted = !!tree && d.planted_trees.some((p) => p.tree_id === tree.id);
  const hasMatches = d.matches.some((m) => m.user_a === me || m.user_b === me);
  let state: TreeState;
  if (!tree) state = "none";
  else if (phase === "before" || phase === "writing" || phase === "waiting") state = "sealed";
  else if (phase === "closed") state = "memory";
  else if (planted) state = "public";
  else if (tree.keep_choice) state = "keep";
  else state = "unopened";
  return { state, phase, hasMatches };
}

export const isUnsealedPhase = (p: Phase) => p === "forest" || p === "closed";
