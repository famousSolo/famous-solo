"use client";

import { useState } from "react";
import type { AgeBand } from "@/lib/mock/db";
import type { ForestTree } from "../data";
import type { GuideResult } from "../guide";
import { StarButton } from "./TreeCard";

/** 목록 보기: 한 줄에 이름 + 키워드 최대 3개, 누르면 글과 별 달기가 펼쳐짐 */
export function TreeList({
  trees,
  guideMap,
  onShowAll,
  onStar,
  onGoto,
  ageLabel,
}: {
  trees: ForestTree[];
  guideMap: Map<string, GuideResult> | null;
  onShowAll: () => void;
  onStar: (treeId: string) => void;
  onGoto: (treeId: string) => void;
  ageLabel: Record<AgeBand, string>;
}) {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return (
    <div className="bg-forest fixed top-0 bottom-[calc(62px+env(safe-area-inset-bottom))] left-1/2 z-[7] w-full max-w-md -translate-x-1/2 overflow-y-auto px-3.5 pt-[calc(98px+env(safe-area-inset-top))] pb-5">
      {guideMap && (
        <div className="mx-0.5 mt-1.5 mb-1 flex items-center justify-between">
          <b>🦌 루돌프의 추천 {trees.length}그루</b>
          <button type="button" className="text-gold text-sm underline" onClick={onShowAll}>
            전체 목록
          </button>
        </div>
      )}
      {!trees.length && (
        <div className="text-forest my-2 rounded-2xl bg-white p-4">조건에 맞는 나무가 없어요</div>
      )}
      {trees.map((t) => {
        const isOpen = open.has(t.treeId);
        return (
          <div key={t.treeId} className="text-forest my-2 overflow-hidden rounded-2xl bg-white">
            <button
              type="button"
              className="flex min-h-[54px] w-full items-center gap-2.5 px-3.5 py-2.5 text-left"
              onClick={() => toggle(t.treeId)}
            >
              <span className="max-w-[38%] shrink-0 truncate font-extrabold">
                {t.nickname}
                {t.starred ? " ⭐" : ""}
              </span>
              <span className="flex min-w-0 flex-1 gap-1 overflow-hidden">
                {t.keywords.slice(0, 3).map((k) => (
                  <span
                    key={k}
                    className="shrink-0 rounded-full bg-[#fff4dc] px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-[#7a5200]"
                  >
                    {k}
                  </span>
                ))}
              </span>
              <span className="text-sm text-black/40">{isOpen ? "▴" : "▾"}</span>
            </button>
            {guideMap && !isOpen && (
              <p className="px-3.5 pb-2.5 text-[13px] text-[#6b5d45]">
                🦌 {guideMap.get(t.treeId)?.reason}
              </p>
            )}
            {isOpen && (
              <div className="border-t border-dashed border-black/10 px-3.5 pb-3">
                <p className="pt-2 text-[13px] text-black/45">
                  {ageLabel[t.ageBand]} · {t.region}
                </p>
                {t.ornaments.map((o, i) => (
                  <div
                    key={i}
                    className="border-t border-dashed border-black/10 py-2.5 first:border-0"
                  >
                    <p className="text-[13px] text-black/50">{o.question}</p>
                    <p>{o.answer}</p>
                  </div>
                ))}
                <div className="flex gap-2">
                  <div className="flex-1">
                    <StarButton starred={t.starred} onStar={() => onStar(t.treeId)} />
                  </div>
                  {guideMap && (
                    <button
                      type="button"
                      className="mt-2.5 min-h-12 flex-1 rounded-2xl bg-[#8b2d24] font-bold text-white"
                      onClick={() => onGoto(t.treeId)}
                    >
                      🦌 데려다줘
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
