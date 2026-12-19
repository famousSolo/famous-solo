"use client";

import Link from "next/link";
import { btn } from "@/components/sosol/BottomCTA";
import { MIN_ORNAMENTS_TO_PLANT } from "@/lib/questions";
import type { MyTree } from "../data";
import { Chips } from "./parts";

/** T-03 간직할까, 심을까? (다 읽은 뒤에만 나옴. 두 선택지는 같은 무게) */
export function ChoiceView({
  tree,
  onKeep,
  onReread,
}: {
  tree: MyTree;
  onKeep: () => void;
  onReread: () => void;
}) {
  const n = tree.ornaments.length;
  const canPlant = n >= MIN_ORNAMENTS_TO_PLANT;
  const choice =
    "flex w-full items-center gap-3.5 rounded-[20px] border-[1.5px] bg-forest-light/60 p-4.5 text-left active:scale-[.985] disabled:opacity-45";
  return (
    <>
      <p className="text-snow/50 text-[13px]">
        {n ? "마지막 글까지 다 읽었어요" : "도착한 글이 없어요"}
      </p>
      <h1 className="mt-1 mb-2 text-[28px] leading-[1.28] font-extrabold tracking-[-0.045em]">
        {n ? (
          <>
            친구 {n}명이 말하는
            <br />
            {tree.nickname}은 이런 사람
          </>
        ) : (
          "내년에는 꼭 받아봐요 🎄"
        )}
      </h1>
      <Chips items={tree.keywords} />
      <div className="mt-5 grid gap-2.5">
        <button type="button" className={`${choice} border-gold/45`} onClick={onKeep}>
          <span className="bg-gold/15 grid size-13 shrink-0 place-items-center rounded-2xl text-[26px]">
            📖
          </span>
          <span>
            <b className="block text-[17px]">추억으로 간직</b>
            <span className="text-snow/70 text-sm">나만 보는 트리로 저장해요</span>
          </span>
        </button>
        {canPlant ? (
          <Link href="/plant" className={`${choice} border-[#7fb38a]/55`}>
            <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-[#7fb38a]/20 text-[26px]">
              🌲
            </span>
            <span>
              <b className="block text-[17px]">숲에 심기</b>
              <span className="text-snow/70 text-sm">고른 글만 공개돼요 · 25일까지</span>
            </span>
          </Link>
        ) : (
          <button type="button" disabled className={`${choice} border-[#7fb38a]/55`}>
            <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-[#7fb38a]/20 text-[26px]">
              🌲
            </span>
            <span>
              <b className="block text-[17px]">숲에 심기</b>
              <span className="text-snow/70 text-sm">
                글이 {MIN_ORNAMENTS_TO_PLANT}개 이상 있어야 심을 수 있어요
              </span>
            </span>
          </button>
        )}
      </div>
      <p className="text-snow/50 mt-3 text-center text-[13px]">
        어느 쪽이든 25일까지는 바꿀 수 있어요
      </p>
      {n > 0 && (
        <button type="button" className={btn.link} onClick={onReread}>
          글 다시 읽기
        </button>
      )}
    </>
  );
}
