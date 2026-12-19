/**
 * 가짜 DB (브라우저 localStorage).
 * DB 연동 전까지 화면을 만들고 흐름을 확인하기 위한 것. 테이블·컬럼 이름은 supabase/migrations 의 스키마와 맞췄다.
 * 각 페이지의 data.ts 가 이 파일을 쓰고, DB 연동이 끝나면 data.ts 안만 Supabase 쿼리로 바꾸면 된다.
 * 스키마에 아직 없는 값은 TODO(DB) 로 표시했다.
 */
import type { QuestionKey } from "@/lib/questions";

export type AgeBand = "20-24" | "25-29" | "30-34" | "35-39" | "40+";
export type Gender = "male" | "female";
export type SeekingGender = Gender | "any";
export type ModerationStatus = "pending" | "approved" | "rejected";

export type Profile = { id: string; nickname: string; fake?: boolean };
export type Tree = {
  id: string;
  owner_id: string;
  slug: string;
  /** TODO(DB): 스키마에 없음. "추억으로 간직" 선택 */
  keep_choice?: boolean;
  /** TODO(DB): 스키마에 없음. 글 쓴 친구들에게 보낸 고마움 */
  thanks_message?: string;
  /** TODO(DB): 스키마에 없음. 한 번이라도 숲에 심었는지 (숲 리포트용) */
  ever_planted?: boolean;
};
export type Ornament = {
  id: string;
  tree_id: string;
  author_id: string;
  author_nickname: string;
  question_key: QuestionKey;
  answer: string;
  cupid_stamp: boolean;
  is_secret: boolean;
  moderation_status: ModerationStatus;
  created_at: string;
};
export type PlantedTree = {
  tree_id: string;
  age_band: AgeBand;
  region: string;
  seeking_gender: SeekingGender;
  keywords: string[];
  planted_at: string;
};
export type ForestOrnament = { tree_id: string; ornament_id: string };
export type Verification = { user_id: string; is_adult: boolean; gender: Gender };
export type Star = { from_user: string; to_tree: string; created_at: string };
export type Match = { id: string; user_a: string; user_b: string; created_at: string };
export type Message = {
  id: string;
  match_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export type MockDB = {
  profiles: Profile[];
  user_verifications: Verification[];
  trees: Tree[];
  ornaments: Ornament[];
  planted_trees: PlantedTree[];
  forest_ornaments: ForestOrnament[];
  stars: Star[];
  matches: Match[];
  messages: Message[];
  /** 현재 로그인한 카카오 사용자 (트리 주인) */
  session: string | null;
  /** 롤링페이퍼를 쓰는 익명 친구 */
  anon_session: string | null;
};

const KEY = "sosol-mock-db-v1";
const empty = (): MockDB => ({
  profiles: [],
  user_verifications: [],
  trees: [],
  ornaments: [],
  planted_trees: [],
  forest_ornaments: [],
  stars: [],
  matches: [],
  messages: [],
  session: null,
  anon_session: null,
});

let cache: MockDB | null = null;

export function db(): MockDB {
  if (cache) return cache;
  cache = empty();
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(KEY) : null;
    if (raw) cache = { ...empty(), ...(JSON.parse(raw) as Partial<MockDB>) };
  } catch {
    // 저장소를 못 쓰면 메모리로만 동작
  }
  return cache;
}

export function save() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(db()));
  } catch {
    // 무시
  }
}

export function resetMockDB() {
  cache = empty();
  save();
}

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(16).slice(2) + Date.now().toString(16);
export const nowIso = () => new Date().toISOString();
export const slugOf = () => uid().replace(/-/g, "").slice(0, 10);
export const nicknameOf = (id: string) =>
  db().profiles.find((p) => p.id === id)?.nickname ?? "알 수 없음";

/** 네트워크처럼 살짝 늦게 응답 (화면 로딩 상태 확인용) */
export const delay = (ms = 80) => new Promise((r) => setTimeout(r, ms));

/** 가짜 실시간 이벤트 (Supabase Realtime 자리) */
type Listener = (payload: unknown) => void;
const listeners = new Map<string, Set<Listener>>();
export function subscribe(channel: string, fn: Listener) {
  if (!listeners.has(channel)) listeners.set(channel, new Set());
  listeners.get(channel)!.add(fn);
  return () => listeners.get(channel)?.delete(fn);
}
export function publish(channel: string, payload: unknown) {
  listeners.get(channel)?.forEach((fn) => fn(payload));
}
