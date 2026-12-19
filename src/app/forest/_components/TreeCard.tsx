"use client";

import type { ReactNode } from "react";
import type { AgeBand } from "@/lib/mock/db";
import type { ForestTree } from "../data";

/** 나무 카드 (아래에서 올라오는 시트). 오너먼트 개수·받은 별 개수는 보여주지 않는다 */
export function TreeCard({
  tree,
  guideReason,
  canNextTour,
  onNextTour,
  onStar,
  onClose,
  ageLabel,
}: {
  tree: ForestTree;
  guideReason?: string;
  canNextTour: boolean;
  onNextTour: () => void;
  onStar: () => void;
  onClose: () => void;
  ageLabel: Record<AgeBand, string>;
}) {
  return (
    <Sheet onClose={onClose}>
      <div className="mb-1.5 flex items-center gap-2 text-[19px] font-extrabold">
        {tree.nickname}
        {tree.mine && <small className="text-[13px] font-normal text-black/45">내 나무</small>}
        <small className="text-[13px] font-normal text-black/45">
          {ageLabel[tree.ageBand]} · {tree.region}
        </small>
      </div>
      <KeywordChips items={tree.keywords} />
      {guideReason && (
        <div className="my-2 rounded-xl bg-[#f6ecd6] px-3 py-2 text-sm text-[#5a4c33]">
          🦌 {guideReason}
        </div>
      )}
      {tree.ornaments.map((o, i) => (
        <div key={i} className="border-t border-dashed border-black/10 py-2.5">
          <p className="text-[13px] text-black/50">{o.question}</p>
          <p className="leading-relaxed">{o.answer}</p>
        </div>
      ))}
      {canNextTour && (
        <button
          type="button"
          className="mt-1 min-h-12 w-full rounded-2xl border border-black/10 font-bold"
          onClick={onNextTour}
        >
          🦌 다음 추천 나무로 ›
        </button>
      )}
      {tree.mine ? (
        <p className="text-sm text-black/45">다른 사람들에게는 이렇게 보여요.</p>
      ) : (
        <StarButton starred={tree.starred} onStar={onStar} />
      )}
    </Sheet>
  );
}

export function StarButton({ starred, onStar }: { starred: boolean; onStar: () => void }) {
  return starred ? (
    <button
      type="button"
      disabled
      className="bg-berry mt-2.5 min-h-12 w-full rounded-2xl font-bold text-white opacity-50"
    >
      ⭐ 별을 달았어요
    </button>
  ) : (
    <button
      type="button"
      className="bg-gold mt-2.5 min-h-12 w-full rounded-2xl font-bold active:scale-[.98]"
      onClick={onStar}
    >
      ⭐ 별 달기
    </button>
  );
}

export function KeywordChips({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((k) => (
        <span
          key={k}
          className="rounded-full bg-[#fff4dc] px-3 py-1 text-[13px] font-semibold text-[#7a5200]"
        >
          {k}
        </span>
      ))}
    </div>
  );
}

export function Sheet({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div className="text-forest fixed bottom-[calc(62px+env(safe-area-inset-bottom))] left-1/2 z-10 max-h-[62dvh] w-full max-w-md -translate-x-1/2 overflow-y-auto overscroll-contain rounded-t-3xl bg-white px-4.5 pb-4 shadow-[0_-6px_24px_rgba(0,0,0,.35)]">
      <div className="sticky top-0 z-[1] -mx-4.5 mb-1 h-9 bg-white px-4.5 pt-2.5">
        <div className="mx-auto h-[5px] w-10 rounded-full bg-black/15" />
        <button
          type="button"
          aria-label="닫기"
          className="absolute top-1 right-2 size-10 text-xl text-black/40"
          onClick={onClose}
        >
          ✕
        </button>
      </div>
      {children}
    </div>
  );
}
