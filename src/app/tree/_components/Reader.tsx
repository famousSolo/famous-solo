"use client";

import { useRef, useState } from "react";
import { btn } from "@/components/sosol/BottomCTA";
import type { OrnamentView } from "../data";
import { OrnamentCard } from "./parts";

/** T-02 한 장씩 넘겨 읽기 (좌우로 밀거나 버튼) */
export function Reader({
  ornaments,
  start = 0,
  doneLabel = "다 읽었어요",
  onDone,
}: {
  ornaments: OrnamentView[];
  start?: number;
  doneLabel?: string;
  onDone: () => void;
}) {
  const [i, setI] = useState(start);
  const [all, setAll] = useState(false);
  const sx = useRef<number | null>(null);
  const last = i === ornaments.length - 1;
  const next = () => (last ? onDone() : setI(i + 1));
  const prev = () => i > 0 && setI(i - 1);

  if (all)
    return (
      <>
        <h1 className="text-[28px] leading-[1.28] font-extrabold tracking-[-0.045em]">
          친구들이 남긴 글
        </h1>
        {ornaments.map((o) => (
          <OrnamentCard key={o.id} o={o} />
        ))}
        <button type="button" className={btn.gold} onClick={onDone}>
          {doneLabel} →
        </button>
      </>
    );

  return (
    <>
      <div className="text-snow/70 flex items-center justify-between text-sm font-semibold">
        <span>🎁 친구 {ornaments.length}명이 남긴 글</span>
        <span className="tabular-nums">
          {i + 1} / {ornaments.length}
        </span>
      </div>
      <div className="my-3 h-1 overflow-hidden rounded-full bg-white/10">
        <i
          className="bg-gold block h-full rounded-full transition-[width]"
          style={{ width: `${((i + 1) / ornaments.length) * 100}%` }}
        />
      </div>
      <div
        key={i}
        className="touch-pan-y select-none"
        onPointerDown={(e) => (sx.current = e.clientX)}
        onPointerUp={(e) => {
          if (sx.current === null) return;
          const dx = e.clientX - sx.current;
          sx.current = null;
          if (dx < -50) next();
          if (dx > 50) prev();
        }}
      >
        <OrnamentCard o={ornaments[i]} big />
      </div>
      <div className="mt-1.5 flex gap-2">
        <button type="button" className={btn.ghost} disabled={i === 0} onClick={prev}>
          ‹ 이전
        </button>
        <button type="button" className={btn.gold} onClick={next}>
          {last ? `${doneLabel} →` : "다음 ›"}
        </button>
      </div>
      <button type="button" className={btn.link} onClick={() => setAll(true)}>
        전체 목록으로 보기
      </button>
    </>
  );
}
