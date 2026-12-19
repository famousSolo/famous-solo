/**
 * /chat 데이터. 지금은 가짜 DB(@/lib/mock), DB 연동 때 이 파일 안만 바꾸면 된다.
 *
 * TODO(DB) 바꿀 때 참고:
 *  - 대화방 목록: supabase.from("matches").select("*")  (RLS: 당사자만)
 *  - 메시지:      supabase.from("messages").select("*").eq("match_id", id).order("created_at")
 *  - 보내기:      supabase.from("messages").insert({ match_id, body })
 *  - 실시간:      supabase.channel(...).on("postgres_changes", { event: "INSERT", table: "messages", filter: `match_id=eq.${id}` }, ...)
 *  - 비밀 오너먼트 단계적 공개: 스키마 RLS TODO (로드맵 "열린 결정": 몇 번째 메시지에서 열지)
 *  - 신고·차단: 테이블 없음 (로드맵 "열린 결정")
 */
import { QUESTIONS } from "@/lib/questions";
import { hasScam, icebreakers, isAbusive } from "@/lib/mock/ai";
import {
  db,
  delay,
  nicknameOf,
  nowIso,
  publish,
  save,
  subscribe,
  uid,
  type Message,
} from "@/lib/mock/db";

const SECRET_EVERY = 10; // 열린 결정: 몇 마디마다 비밀 오너먼트 하나 공개
const BOT_REPLIES = [
  "헉 맞아요 ㅋㅋ 친구들이 그런 얘기를 썼구나",
  "저도 롤링페이퍼 보고 놀랐어요 ㅎㅎ",
  "크리스마스에 뭐 하세요?",
  "그 얘기 하면 길어지는데… 만나서 해줄게요 😆",
  "오 취향 잘 맞는 것 같아요!",
];

const partnerOf = (m: { user_a: string; user_b: string }, me: string) =>
  m.user_a === me ? m.user_b : m.user_a;
const qText = (k: string) => QUESTIONS.find((q) => q.key === k)?.text ?? "";

export type RoomSummary = { id: string; partner: string; last: string; at: string };

export async function getRooms(): Promise<RoomSummary[]> {
  await delay();
  const d = db();
  const me = d.session!;
  return d.matches
    .filter((m) => m.user_a === me || m.user_b === me)
    .map((m) => {
      const last = d.messages.filter((x) => x.match_id === m.id).at(-1);
      return {
        id: m.id,
        partner: nicknameOf(partnerOf(m, me)),
        last: last?.body ?? "",
        at: last?.created_at ?? m.created_at,
      };
    })
    .sort((a, b) => b.at.localeCompare(a.at));
}

export type Room = {
  me: string;
  partner: { id: string; nickname: string; keywords: string[] };
  messages: Message[];
  ornaments: { question: string; answer: string }[];
  icebreakers: string[];
  secrets: { unlocked: { question: string; answer: string }[]; locked: number; nextAt: number };
};

export async function getRoom(matchId: string): Promise<Room | null> {
  await delay();
  const d = db();
  const me = d.session!;
  const m = d.matches.find((x) => x.id === matchId && (x.user_a === me || x.user_b === me));
  if (!m) return null;
  const pid = partnerOf(m, me);
  const tree = d.trees.find((t) => t.owner_id === pid);
  const planted = tree ? d.planted_trees.find((p) => p.tree_id === tree.id) : undefined;
  const picked = new Set(
    d.forest_ornaments.filter((f) => f.tree_id === tree?.id).map((f) => f.ornament_id),
  );
  const orns = tree
    ? d.ornaments.filter((o) => o.tree_id === tree.id && o.moderation_status === "approved")
    : [];
  const shown = orns.filter((o) => picked.has(o.id));
  const secrets = orns.filter((o) => o.is_secret);
  const messages = d.messages.filter((x) => x.match_id === m.id);
  const unlocked = Math.min(secrets.length, Math.floor(messages.length / SECRET_EVERY));
  return {
    me,
    partner: { id: pid, nickname: nicknameOf(pid), keywords: planted?.keywords ?? [] },
    messages,
    ornaments: shown.map((o) => ({ question: qText(o.question_key), answer: o.answer })),
    icebreakers: icebreakers(shown.map((o) => o.answer)),
    secrets: {
      unlocked: secrets
        .slice(0, unlocked)
        .map((o) => ({ question: qText(o.question_key), answer: o.answer })),
      locked: secrets.length - unlocked,
      nextAt: (unlocked + 1) * SECRET_EVERY,
    },
  };
}

function post(matchId: string, sender: string, body: string) {
  const msg: Message = {
    id: uid(),
    match_id: matchId,
    sender_id: sender,
    body,
    created_at: nowIso(),
  };
  db().messages.push(msg);
  save();
  publish(`messages:${matchId}`, msg);
}

export async function sendMessage(matchId: string, text: string) {
  await delay(30);
  const d = db();
  const body = text.trim().slice(0, 1000);
  if (!body) throw new Error("내용을 입력해주세요");
  if (isAbusive(body)) throw new Error("상대를 불쾌하게 할 수 있는 표현이에요");
  const m = d.matches.find((x) => x.id === matchId)!;
  post(matchId, d.session!, body);
  // 가짜 상대는 자동으로 답장
  const pid = partnerOf(m, d.session!);
  if (d.profiles.find((p) => p.id === pid)?.fake)
    setTimeout(
      () => post(matchId, pid, BOT_REPLIES[Math.floor(Math.random() * BOT_REPLIES.length)]),
      1200,
    );
}

/** 새 메시지 실시간 구독 (Supabase Realtime 자리) */
export function onMessage(matchId: string, fn: (m: Message) => void) {
  return subscribe(`messages:${matchId}`, (p) => fn(p as Message));
}

/** 외부 메신저·금전 요구 감지 → 경고 문구 */
export const isScamWarning = hasScam;

/** TODO(DB): 신고·차단 테이블과 흐름 (로드맵 열린 결정) */
export async function report(partnerId: string) {
  await delay();
  void partnerId;
  return "신고가 접수됐어요";
}
export async function block(partnerId: string) {
  await delay();
  void partnerId;
  return "차단했어요. 숲에서 서로 보이지 않아요";
}
