"use client";

import { useState } from "react";
import { btn, card } from "@/components/sosol/BottomCTA";
import { toast } from "@/components/sosol/Toast";
import { sendThanks, type OrnamentView } from "../data";

/** 키워드 칩 (내 트리 화면용 작은 크기) */
export function Chips({ items }: { items: string[] }) {
  return (
    <div className="mt-3.5 flex flex-wrap gap-1.5">
      {items.map((k) => (
        <span
          key={k}
          className="bg-gold text-gold-ink rounded-full px-[9px] py-[3px] text-[10.5px] font-semibold"
        >
          {k}
        </span>
      ))}
    </div>
  );
}

export function OrnamentCard({ o, big = false }: { o: OrnamentView; big?: boolean }) {
  return (
    <div className={`${card} ${big ? "flex min-h-80 flex-col justify-center px-6.5 py-7" : ""}`}>
      <div className="text-muted mb-1.5 text-[13px] font-medium">
        {o.cupidStamp && (
          <span className="bg-berry mr-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-white">
            💘 연애 추천
          </span>
        )}
        {o.isSecret && (
          <span className="mr-1.5 rounded-md bg-[#6a4bd9] px-1.5 py-0.5 text-[11px] font-bold text-white">
            🔒 비밀
          </span>
        )}
        {o.question}
      </div>
      <div
        className={`whitespace-pre-wrap ${big ? "my-2.5 text-[21px] leading-relaxed font-semibold tracking-tight" : "text-base leading-relaxed"}`}
      >
        {o.answer}
      </div>
      <div className="text-muted mt-2.5 text-right text-[13px]">from. {o.author}</div>
    </div>
  );
}

export function ThanksForm({
  initial,
  friendCount,
  onSent,
}: {
  initial: string | null;
  friendCount: number;
  onSent: (msg: string) => void;
}) {
  const [msg, setMsg] = useState(initial ?? "다들 고마워! 덕분에 따뜻한 크리스마스 보내고 있어 🎄");
  return (
    <div className={card}>
      <p className="text-muted text-[13px]">글을 써준 친구 {friendCount}명에게 알림이 가요</p>
      <label htmlFor="thanks" className="sr-only">
        고마워요 메시지
      </label>
      <textarea
        id="thanks"
        maxLength={200}
        value={msg}
        onChange={(e) => setMsg(e.target.value)}
        className="mt-2 min-h-28 w-full rounded-2xl border-[1.5px] border-black/10 px-4 py-3 text-base focus:border-[#7fb38a] focus:outline-none"
      />
      <button
        type="button"
        className={`${btn.primary} mt-2`}
        onClick={async () => {
          try {
            const n = await sendThanks(msg);
            toast(`💌 친구 ${n}명에게 보냈어요`);
            onSent(msg);
          } catch (e) {
            toast(e instanceof Error ? e.message : "문제가 생겼어요");
          }
        }}
      >
        보내기
      </button>
    </div>
  );
}

/** 제목 + 오른쪽 "숲에 공개" 스위치 (K-01, G-01) */
export function TreeHead({
  nickname,
  published,
  busy,
  onToggle,
}: {
  nickname: string;
  published: boolean;
  busy?: boolean;
  onToggle: (next: boolean) => void;
}) {
  return (
    <>
      <p className="text-snow/60 text-[13px]">2026 크리스마스</p>
      <div className="flex items-center justify-between gap-3">
        <h1 className="my-1 min-w-0 text-[28px] leading-[1.28] font-extrabold tracking-[-0.045em]">
          {nickname}의 트리
        </h1>
        <label className="text-snow/75 flex shrink-0 cursor-pointer items-center gap-2 text-sm font-semibold">
          <span>숲에 공개</span>
          <span className="relative h-7 w-[46px] shrink-0">
            <input
              type="checkbox"
              aria-label="숲에 공개"
              className="peer absolute inset-0 z-10 m-0 cursor-pointer opacity-0 disabled:cursor-default"
              checked={published}
              disabled={busy}
              onChange={(e) => onToggle(e.target.checked)}
            />
            <i className="peer-checked:bg-gold peer-focus-visible:outline-gold absolute inset-0 rounded-full bg-white/20 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 after:absolute after:top-[3px] after:left-[3px] after:size-[22px] after:rounded-full after:bg-white after:transition-transform after:content-[''] peer-checked:[&::after]:translate-x-[18px]" />
          </span>
        </label>
      </div>
    </>
  );
}
