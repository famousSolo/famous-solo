"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { btn } from "@/components/sosol/BottomCTA";
import { SnowGlobe } from "@/components/sosol/SnowGlobe";
import { toast } from "@/components/sosol/Toast";
import { SCHEDULE } from "@/lib/schedule";
import type { MyTree } from "../data";

/** T-01 봉인된 트리: 선물 상자 스노우볼 + 도착 개수 + 공유 (내용은 절대 보여주지 않음) */
export function SealedView({ tree, onShare }: { tree: MyTree; onShare: () => void }) {
  const boxes = Array.from({ length: tree.count }, () => ({}));
  return (
    <>
      <h1 className="mt-1 text-[26px] font-extrabold tracking-tight">{tree.nickname}의 트리</h1>
      <p className="text-snow/70 text-[15px]">
        {tree.count ? (
          <>
            오너먼트 <b className="text-snow">{tree.count}개</b> 도착! 이브에 열려요 🎁
          </>
        ) : (
          "아직 도착한 오너먼트가 없어요. 친구들에게 링크를 보내보세요!"
        )}
      </p>
      <SnowGlobe
        items={boxes}
        sealed
        label={`2026 · ${tree.nickname}`}
        hint="선물 상자는 이브 0시에 열려요"
        onTap={() => toast("12월 24일 0시에 열려요 🤫")}
      />
      <div className="mt-3 text-center">
        <span className="text-snow/50 text-[13px]">이브 자정까지</span>
        <Countdown to={SCHEDULE.unsealAt} />
      </div>
      <button type="button" className={`${btn.primary} mt-2.5`} onClick={onShare}>
        단톡방에 링크 공유하기
      </button>
      <Link href="/waiting" className={`${btn.ghost} mt-2.5`}>
        자정 대기실 가기
      </Link>
      <p className="text-snow/45 mt-3 text-center text-[13px]">
        친구들의 글은 나도 이브 전에는 볼 수 없어요 🤫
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
  if (left === null) return <div className="text-gold h-10 text-[34px] font-extrabold" />;
  const d = Math.floor(left / 864e5),
    h = Math.floor(left / 36e5) % 24,
    m = Math.floor(left / 6e4) % 60,
    s = Math.floor(left / 1e3) % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    <div className="text-gold text-[34px] font-extrabold tabular-nums">
      {(d ? `${d}일 ` : "") + `${p(h)}:${p(m)}:${p(s)}`}
    </div>
  );
}
