"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppBar } from "@/components/sosol/AppBar";
import { btn, card } from "@/components/sosol/BottomCTA";
import { TabBar } from "@/components/sosol/TabBar";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { getRooms, onAnyMessage, type RoomSummary } from "../data";

const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });

export function RoomList() {
  const user = useCurrentUser("/chat");
  const [rooms, setRooms] = useState<RoomSummary[] | null>(null);
  useEffect(() => {
    if (!user) return;
    const load = () =>
      getRooms()
        .then(setRooms)
        .catch(() => undefined);
    void load();
    // 새 메시지가 오면 목록(마지막 메시지, 순서, 안 읽은 수)을 다시 불러온다
    const off = onAnyMessage(() => void load());
    // 다른 앱에 갔다가 돌아왔을 때도 갱신
    const onVisible = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      off();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [user]);

  return (
    <>
      <AppBar title="대화" />
      <main className="px-5 pt-2">
        <p className="text-snow/70 text-[15px]">
          서로 별을 단 사람과만 대화할 수 있어요. 숲이 닫혀도 대화방은 남아요.
        </p>
        {rooms?.length === 0 && (
          <div className={card}>
            아직 매칭된 사람이 없어요.
            <br />
            숲에서 마음에 드는 나무에 별을 달아보세요 ⭐
            <Link href="/forest" className={`${btn.gold} mt-3`}>
              숲으로 가기
            </Link>
          </div>
        )}
        {rooms?.map((r) => (
          <Link key={r.id} href={`/chat/${r.id}`} className={`${card} flex items-center gap-3`}>
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e7f4ec] text-2xl">
              🎄
            </span>
            <span className="min-w-0 flex-1">
              <b className="block">{r.partner}</b>
              <span className="text-muted block truncate text-sm">
                {r.last || "첫 마디를 건네보세요 👋"}
              </span>
            </span>
            <span className="flex flex-col items-end gap-1 self-start">
              <span className="text-muted text-xs">{hhmm(r.at)}</span>
              {r.unread > 0 && (
                <span className="bg-forest text-snow min-w-5 rounded-full px-1.5 text-center text-xs leading-5 font-bold">
                  {r.unread > 99 ? "99+" : r.unread}
                </span>
              )}
            </span>
          </Link>
        ))}
      </main>
      <TabBar active="chat" />
    </>
  );
}
