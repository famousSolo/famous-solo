"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { btn, pill } from "@/components/sosol/BottomCTA";
import { SnowGlobe } from "@/components/sosol/SnowGlobe";
import { toast } from "@/components/sosol/Toast";
import { SCHEDULE } from "@/lib/schedule";
import type { MyTree } from "../data";

/** T-01 봉인된 트리: 선물 상자 스노우볼 + 도착 개수 + 공유 (내용은 절대 보여주지 않음) */
export function SealedView({ tree, onShare }: { tree: MyTree; onShare: () => void }) {
  const boxes = Array.from({ length: tree.count }, () => ({}));
  return (
    <>
      <div className="text-center">
        <span className={pill}>✦ 나만의 크리스마스 트리</span>
        <h1 className="mt-1.5 mb-1 text-[28px] leading-[1.28] font-extrabold tracking-[-0.045em]">
          {tree.nickname}의 트리
        </h1>
        <p className="text-snow/75 text-[15px]">친구들의 마음이 하나씩 모이고 있어요</p>
        <div className="mx-auto max-w-[230px]">
          <SnowGlobe
            items={boxes}
            sealed
            label={`2026 · ${tree.nickname}`}
            hint="선물 상자는 이브 0시에 열려요"
            onTap={() => toast("12월 24일 0시에 열려요 🤫")}
          />
        </div>
      </div>
      <div className="border-gold/20 bg-gold/10 my-2.5 flex items-center gap-3 rounded-[17px] border px-4 py-3.5">
        <span className="bg-gold/15 text-gold grid size-[38px] shrink-0 place-items-center rounded-xl text-[19px]">
          🎁
        </span>
        <p className="text-snow/75 text-sm leading-snug">
          {tree.count ? (
            <>
              <b className="text-snow">오너먼트 {tree.count}개 도착!</b>
              <br />
              이브에 함께 열어봐요
            </>
          ) : (
            <>
              <b className="text-snow">첫 오너먼트를 기다리는 중</b>
              <br />
              친구들에게 링크를 보내보세요
            </>
          )}
        </p>
      </div>
      <div className="rounded-2xl bg-white/5 p-2.5 text-center">
        <span className="text-snow/60 text-[13px]">이브 자정까지</span>
        <Countdown to={SCHEDULE.unsealAt} />
      </div>
      <button type="button" className={`${btn.primary} mt-3.5`} onClick={onShare}>
        친구에게 내 트리 공유하기 →
      </button>
      <Link href="/waiting" className={`${btn.ghost} mt-2.5`}>
        자정 대기실 가기
      </Link>
      <p className="text-snow/60 mt-3 text-center text-[13px]">
        친구들의 글은 이브 전까지 비밀이에요 🤫
      </p>
    </>
  );
}

function Countdown({ to }: { to: Date }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, to.getTime() - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [to]);
  if (left === null) return <div className="text-gold h-9 text-[29px] font-extrabold" />;
  const d = Math.floor(left / 864e5),
    h = Math.floor(left / 36e5) % 24,
    m = Math.floor(left / 6e4) % 60,
    s = Math.floor(left / 1e3) % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    <div className="text-gold text-[29px] font-extrabold tabular-nums">
      {(d ? `${d}일 ` : "") + `${p(h)}:${p(m)}:${p(s)}`}
    </div>
  );
}
