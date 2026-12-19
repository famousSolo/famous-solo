/**
 * /chat 데이터 (Supabase).
 *
 *  - 대화 목록:   rpc("my_rooms")              당사자만, 차단된 방 제외, 안 읽은 수 포함
 *  - 읽음 표시:   rpc("mark_room_read")        대화방을 볼 때 호출
 *  - 대화방 정보: rpc("get_match_room")        상대 닉네임·키워드·숲에 건 글·비밀 오너먼트 (DB가 공개 여부 판단)
 *  - 메시지:      messages 테이블 (RLS: 당사자만, 차단 시 읽기·쓰기 불가)
 *  - 실시간:      Supabase Realtime postgres_changes (messages INSERT)
 *  - 신고·차단:   reports / blocks 테이블
 *
 * 규칙은 supabase/migrations/20261219070824_chat_room_and_safety.sql 상단 주석 참고.
 */
import { createClient } from "@/lib/supabase/client";
import { QUESTIONS } from "@/lib/questions";
// 규칙 기반 문장 처리 (DB 아님). 가짜 DB를 지울 때 이 함수들은 다른 곳으로 옮겨야 한다.
import { hasScam, icebreakers, isAbusive } from "@/lib/mock/ai";
import type { Database } from "@/types/database";

export type Message = Database["public"]["Tables"]["messages"]["Row"];

const supabase = () => createClient();
const qText = (k: string) => QUESTIONS.find((q) => q.key === k)?.text ?? "";

async function myId() {
  const { data } = await supabase().auth.getUser();
  if (!data.user) throw new Error("로그인이 필요해요");
  return data.user.id;
}

export type RoomSummary = {
  id: string;
  partner: string;
  last: string;
  at: string;
  unread: number;
};

export async function getRooms(): Promise<RoomSummary[]> {
  const { data, error } = await supabase().rpc("my_rooms");
  if (error) throw error;
  return data.map((r) => ({
    id: r.match_id,
    partner: r.partner_nickname,
    last: r.last_body ?? "",
    at: r.last_at,
    unread: r.unread_count,
  }));
}

/** 대화방을 읽었다고 기록 (대화방을 열 때, 대화방에 있는 동안 새 메시지를 받을 때) */
export async function markRead(matchId: string) {
  await supabase().rpc("mark_room_read", { p_match_id: matchId });
}

/** 내 모든 대화방의 새 메시지 실시간 구독 (대화 목록용). RLS 때문에 내 대화방 메시지만 온다 */
export function onAnyMessage(fn: (m: Message) => void) {
  const db = supabase();
  const channel = db
    .channel("messages:mine")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) =>
      fn(payload.new as Message),
    )
    .subscribe();
  return () => void db.removeChannel(channel);
}

type QA = { question: string; answer: string };
export type Room = {
  me: string;
  partner: { id: string; nickname: string; keywords: string[] };
  messages: Message[];
  ornaments: QA[];
  icebreakers: string[];
  secrets: { unlocked: QA[]; locked: number; nextAt: number };
};

type RoomRpc = {
  partner: { id: string; nickname: string; keywords: string[] };
  ornaments: { question_key: string; answer: string }[];
  secrets: {
    unlocked: { question_key: string; answer: string }[];
    locked: number;
    every: number;
    message_count: number;
  };
};

const toQA = (o: { question_key: string; answer: string }): QA => ({
  question: qText(o.question_key),
  answer: o.answer,
});

/** 대화방 정보 + 메시지. 당사자가 아니거나 차단된 방이면 null */
export async function getRoom(matchId: string): Promise<Room | null> {
  const db = supabase();
  const [me, room, msgs] = await Promise.all([
    myId(),
    db.rpc("get_match_room", { p_match_id: matchId }),
    db.from("messages").select("*").eq("match_id", matchId).order("created_at").order("id"),
  ]);
  if (room.error) throw room.error;
  if (msgs.error) throw msgs.error;
  const r = room.data as RoomRpc | null;
  if (!r) return null;

  const ornaments = r.ornaments.map(toQA);
  const unlocked = r.secrets.unlocked.map(toQA);
  return {
    me,
    partner: r.partner,
    messages: msgs.data,
    ornaments,
    icebreakers: icebreakers(ornaments.map((o) => o.answer)),
    secrets: {
      unlocked,
      locked: r.secrets.locked,
      nextAt: (unlocked.length + 1) * r.secrets.every,
    },
  };
}

// 내가 보낸 메시지를 실시간 이벤트를 기다리지 않고 바로 화면에 넣기 위한 로컬 알림
const localListeners = new Map<string, Set<(m: Message) => void>>();

export async function sendMessage(matchId: string, text: string) {
  const body = text.trim().slice(0, 1000);
  if (!body) throw new Error("내용을 입력해주세요");
  if (isAbusive(body)) throw new Error("상대를 불쾌하게 할 수 있는 표현이에요");
  const { data, error } = await supabase()
    .from("messages")
    .insert({ match_id: matchId, body })
    .select()
    .single();
  if (error) throw new Error("메시지를 보내지 못했어요. 대화가 종료됐을 수 있어요");
  localListeners.get(matchId)?.forEach((fn) => fn(data));
}

/** 새 메시지 실시간 구독. 같은 메시지가 두 번 올 수 있으니 받는 쪽에서 id로 중복을 거른다 */
export function onMessage(matchId: string, fn: (m: Message) => void) {
  const db = supabase();
  const channel = db
    .channel(`messages:${matchId}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", filter: `match_id=eq.${matchId}` },
      (payload) => fn(payload.new as Message),
    )
    .subscribe();

  if (!localListeners.has(matchId)) localListeners.set(matchId, new Set());
  localListeners.get(matchId)!.add(fn);

  return () => {
    localListeners.get(matchId)?.delete(fn);
    void db.removeChannel(channel);
  };
}

/** 외부 메신저·금전 요구 감지 → 경고 문구 */
export const isScamWarning = hasScam;

export async function report(partnerId: string, matchId?: string) {
  const { error } = await supabase()
    .from("reports")
    .insert({ reported_id: partnerId, match_id: matchId ?? null });
  if (error) throw new Error("신고를 접수하지 못했어요");
  return "신고가 접수됐어요";
}

/** 차단: 양쪽 대화 목록에서 방이 사라지고 메시지를 보낼 수 없다.
 *  TODO(숲 담당): 숲에서도 차단한 사람·차단당한 사람의 나무를 서로 숨기기 (blocks 테이블 참고) */
export async function block(partnerId: string) {
  const { error } = await supabase().from("blocks").insert({ blocked_id: partnerId });
  if (error && error.code !== "23505") throw new Error("차단하지 못했어요");
  return "차단했어요. 이제 서로 대화할 수 없어요";
}
