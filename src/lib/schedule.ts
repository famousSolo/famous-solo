/**
 * 서비스 일정 (모두 KST 기준). DB의 public.event_* 함수와 값을 맞춰야 한다:
 * supabase/migrations/20261219000000_init.sql
 */
export const SCHEDULE = {
  /** 롤링페이퍼 작성 시작 */
  writeOpensAt: new Date("2026-12-01T00:00:00+09:00"),
  /** 이브 자정 대기실 오픈 */
  waitingRoomOpensAt: new Date("2026-12-23T23:50:00+09:00"),
  /** 작성 마감 = 동시 개봉 = 숲 오픈 */
  unsealAt: new Date("2026-12-24T00:00:00+09:00"),
  /** 숲 닫힘 (대화방은 유지) */
  forestClosesAt: new Date("2026-12-26T00:00:00+09:00"),
} as const;

export type Phase = "before" | "writing" | "waiting" | "forest" | "closed";

export function now(): Date {
  const fake = process.env.NEXT_PUBLIC_FAKE_NOW;
  return fake ? new Date(fake) : new Date();
}

export function getPhase(at: Date = now()): Phase {
  const t = at.getTime();
  if (t < SCHEDULE.writeOpensAt.getTime()) return "before";
  if (t < SCHEDULE.waitingRoomOpensAt.getTime()) return "writing";
  if (t < SCHEDULE.unsealAt.getTime()) return "waiting";
  if (t < SCHEDULE.forestClosesAt.getTime()) return "forest";
  return "closed";
}

export const canWrite = (at: Date = now()) => at >= SCHEDULE.writeOpensAt && at < SCHEDULE.unsealAt;
export const isUnsealed = (at: Date = now()) => at >= SCHEDULE.unsealAt;
export const isForestOpen = (at: Date = now()) =>
  at >= SCHEDULE.unsealAt && at < SCHEDULE.forestClosesAt;
