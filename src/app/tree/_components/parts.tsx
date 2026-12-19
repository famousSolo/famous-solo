"use client";

import { useState } from "react";
import { btn, card } from "@/components/sosol/BottomCTA";
import { toast } from "@/components/sosol/Toast";
import { sendThanks, type OrnamentView } from "../data";

export function Chips({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((k) => (
        <span
          key={k}
          className="bg-gold/15 text-gold rounded-full px-3 py-1 text-[13px] font-semibold"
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
      <div className="mb-1.5 text-[13px] font-medium text-black/50">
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
      <div className="mt-2.5 text-right text-[13px] text-black/50">from. {o.author}</div>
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
      <p className="text-[13px] text-black/50">글을 써준 친구 {friendCount}명에게 알림이 가요</p>
      <label htmlFor="thanks" className="sr-only">
        고마워요 메시지
      </label>
      <textarea
        id="thanks"
        maxLength={200}
        value={msg}
        onChange={(e) => setMsg(e.target.value)}
        className="mt-2 min-h-28 w-full rounded-2xl border-[1.5px] border-black/10 px-4 py-3 text-base focus:border-[#2f9e6a] focus:outline-none"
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

export function StatusPill({ children }: { children: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2f9e6a]/20 px-3 py-1 text-[13px] font-semibold text-[#8fe0b6]">
      {children}
    </span>
  );
}
