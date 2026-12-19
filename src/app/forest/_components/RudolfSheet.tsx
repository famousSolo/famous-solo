"use client";

import { useState } from "react";
import type { GuideResult } from "../guide";
import { KeywordChips, Sheet } from "./TreeCard";

const EXAMPLES = [
  "웃기고 요리 잘하는 사람",
  "서울 사는 다정한 사람",
  "여행 좋아하는 20대",
  "차분하고 든든한 사람",
];

/** AI 루돌프: 조건 → 추천 나무 + 이유 → 🦌 따라가기 / 📋 목록으로 받아보기 */
export function RudolfSheet({
  guide,
  thinking,
  onAsk,
  onClose,
  onFollow,
  onAsList,
}: {
  guide: { reply: string; results: GuideResult[] } | null;
  thinking: boolean;
  onAsk: (q: string) => void;
  onClose: () => void;
  onFollow: () => void;
  onAsList: () => void;
}) {
  const [q, setQ] = useState("");
  const submit = (text: string) => {
    onAsk(text);
    setQ("");
  };
  return (
    <Sheet onClose={onClose}>
      <div className="mb-2 flex items-center gap-2.5">
        <span className="grid size-[42px] place-items-center rounded-full bg-[#f3e1c9] text-2xl">
          🦌
        </span>
        <div>
          <b>AI 루돌프</b>
          <p className="text-muted text-[13px]">조건을 말하면 그 나무까지 데려다줘요</p>
        </div>
      </div>
      <div className="mb-2.5 rounded-[4px_16px_16px_16px] bg-[#eef3ef] px-3.5 py-2.5 text-[15px] leading-relaxed">
        {thinking
          ? "찾아보는 중 ···"
          : (guide?.reply ?? "어떤 사람을 찾고 있어요? 말해주면 딱 맞는 나무까지 안내할게요!")}
      </div>
      {!thinking && guide && guide.results.length > 0 && (
        <>
          {guide.results.map((g, i) => (
            <div key={g.treeId} className="border-t border-dashed border-black/10 py-2.5">
              <div className="flex items-center gap-2">
                <b>
                  {i + 1}. {g.nickname}
                </b>
                <KeywordChips items={g.keywords.slice(0, 3)} />
              </div>
              {g.reason && <p className="mt-1 text-[13px] text-[#6b5d45]">{g.reason}</p>}
              {g.quote && <p className="text-muted text-[13px]">“{g.quote}”</p>}
            </div>
          ))}
          <div className="my-2.5 flex gap-2">
            <button
              type="button"
              className="min-h-[46px] flex-1 rounded-2xl bg-[#8b2d24] font-bold text-white"
              onClick={onFollow}
            >
              🦌 따라가기
            </button>
            <button
              type="button"
              className="bg-gold text-gold-ink min-h-[46px] flex-1 rounded-2xl font-bold"
              onClick={onAsList}
            >
              📋 목록으로 받아보기
            </button>
          </div>
        </>
      )}
      <div className="flex gap-1.5 overflow-x-auto pb-2">
        {EXAMPLES.map((e) => (
          <button
            key={e}
            type="button"
            className="shrink-0 rounded-full border border-black/10 px-3 py-1.5 text-[13px] text-[#5a4c33]"
            onClick={() => submit(e)}
          >
            {e}
          </button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit(q);
        }}
      >
        <label htmlFor="rudolf-q" className="sr-only">
          원하는 사람
        </label>
        <input
          id="rudolf-q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="예) 운동 좋아하는 서울 사람"
          autoComplete="off"
          enterKeyHint="send"
          className="min-h-12 flex-[3] rounded-2xl border-[1.5px] border-black/10 px-3.5 text-base"
        />
        <button
          type="submit"
          className="bg-gold text-gold-ink min-h-12 flex-1 rounded-2xl font-bold"
        >
          물어보기
        </button>
      </form>
    </Sheet>
  );
}
