"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppBar } from "@/components/sosol/AppBar";
import { btn, pill } from "@/components/sosol/BottomCTA";
import { SCHEDULE } from "@/lib/schedule";
import { currentPhase, isUnsealedPhase } from "@/lib/my-state";
import { createClient } from "@/lib/supabase/client";

/**
 * 대기실: 카운트다운 + 함께 기다리는 사람 수 → 0시에 동시 개봉
 * 함께 기다리는 사람 수는 Supabase Realtime Presence 로 센다 (이 화면을 열어 둔 사람 수, DB 저장 없음)
 */
export function WaitingScreen() {
  const router = useRouter();
  const [left, setLeft] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [people, setPeople] = useState(1);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    const tick = () => {
      const ms = SCHEDULE.unsealAt.getTime() - Date.now();
      setLeft(Math.max(0, ms));
      setOpen(isUnsealedPhase(currentPhase()) || ms <= 0);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  // 실시간 접속자 수
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel("waiting-room", {
      config: { presence: { key: crypto.randomUUID() } },
    });
    channel
      .on("presence", { event: "sync" }, () => {
        setPeople(Math.max(1, Object.keys(channel.presenceState()).length));
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void channel.track({ at: Date.now() });
      });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  const p2 = (n: number) => String(n).padStart(2, "0");
  const time =
    left === null
      ? ""
      : (left >= 864e5 ? `${Math.floor(left / 864e5)}일 ` : "") +
        `${p2(Math.floor(left / 36e5) % 24)}:${p2(Math.floor(left / 6e4) % 60)}:${p2(Math.floor(left / 1e3) % 60)}`;

  return (
    <>
      <AppBar title="자정 대기실" back="/tree" />
      <main className="px-5 pt-[min(9vh,72px)] text-center">
        <div className="border-gold/20 rounded-[26px] border bg-white/5 px-5 py-7.5">
          {!open ? (
            <>
              <span className={pill}>✦ 이브 자정 대기실</span>
              <div className="bg-gold/10 mx-auto my-4.5 grid size-33 place-items-center rounded-[36px] text-[74px] shadow-[0_20px_42px_rgba(0,0,0,.18)]">
                🎁
              </div>
              <h1 className="text-[28px] leading-[1.28] font-extrabold tracking-[-0.045em]">
                곧 선물이 열려요
              </h1>
              <div className="text-gold my-4.5 text-[33px] font-extrabold tabular-nums">{time}</div>
              <p className="text-snow/75 mb-2 text-[15px]">
                지금 함께 기다리는 솔로{" "}
                <b className="text-gold tabular-nums">{people.toLocaleString()}</b>명
              </p>
              <p className="text-snow/60 text-[13px]">
                0시가 되면 모두의 선물 상자가 동시에 열려요
              </p>
              <Link href="/tree" className={`${btn.ghost} mt-4`}>
                내 트리로 돌아가기
              </Link>
            </>
          ) : (
            <>
              <button
                type="button"
                aria-label="선물 상자 열기"
                className="bg-gold/10 mx-auto my-4.5 grid size-33 place-items-center rounded-[36px] text-[74px] shadow-[0_20px_42px_rgba(0,0,0,.18)] transition-transform active:scale-90"
                onClick={() => {
                  setOpening(true);
                  setTimeout(() => router.push("/tree"), 600);
                }}
              >
                {opening ? "✨" : "🎁"}
              </button>
              <h1 className="text-[28px] leading-[1.28] font-extrabold tracking-[-0.045em]">
                메리 크리스마스 이브!
              </h1>
              <p className="text-snow/75 mt-2 mb-6 text-[15px]">
                선물 상자를 눌러서 친구들의 글을 열어보세요
              </p>
              <button type="button" className={btn.gold} onClick={() => router.push("/tree")}>
                열어보기
              </button>
            </>
          )}
        </div>
      </main>
    </>
  );
}
