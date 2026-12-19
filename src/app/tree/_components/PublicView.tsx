"use client";

import Link from "next/link";
import { useState } from "react";
import { btn, card } from "@/components/sosol/BottomCTA";
import { MenuList } from "@/components/sosol/MenuList";
import { withdrawTree, type MyTree } from "../data";
import { saveTreeImage } from "./KeepView";
import { StatusPill, ThanksForm } from "./parts";

/** G-01 공개 홈: 숲에서 보이는 내 모습 + 숲으로 가기 + 나무 거두기 (받은 별 개수는 보여주지 않음) */
export function PublicView({
  tree,
  onRead,
  onThanksSent,
  onChanged,
}: {
  tree: MyTree;
  onRead: () => void;
  onThanksSent: (m: string) => void;
  onChanged: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [thanksOpen, setThanksOpen] = useState(false);
  const p = tree.planted!;
  return (
    <>
      <h1 className="mt-1 mb-2 text-[26px] font-extrabold tracking-tight">
        {tree.nickname}의 트리
      </h1>
      <StatusPill>🌲 숲에 심어져 있어요</StatusPill>
      <div className={card}>
        <p className="mb-1.5 text-[13px] text-black/50">숲에서 다른 사람에게 보이는 모습</p>
        <b className="mb-1.5 block text-lg">{tree.nickname}</b>
        <div className="flex flex-wrap gap-1.5">
          {p.keywords.map((k) => (
            <span
              key={k}
              className="rounded-full bg-[#fff4dc] px-3 py-1 text-[13px] font-semibold text-[#7a5200]"
            >
              {k}
            </span>
          ))}
        </div>
        {p.ornaments.map((o) => (
          <div key={o.id} className="mt-2.5 border-t border-dashed border-black/10 pt-2.5">
            <p className="text-[13px] text-black/50">{o.question}</p>
            <p>{o.answer}</p>
          </div>
        ))}
      </div>
      <Link href="/forest" className={btn.gold}>
        🌲 숲으로 가기
      </Link>
      <MenuList
        items={[
          {
            icon: "✏️",
            label: "공개할 글 바꾸기",
            meta: `${p.ornaments.length}개 공개 중`,
            href: "/plant",
          },
          {
            icon: "📖",
            label: "전체 글 다시 읽기",
            meta: `${tree.ornaments.length}개`,
            onClick: onRead,
          },
          {
            icon: "💌",
            label: "친구들에게 고마워요 보내기",
            meta: tree.thanksMessage ? "보냄" : undefined,
            onClick: () => setThanksOpen(true),
          },
          { icon: "🖼", label: "이미지로 저장", onClick: () => saveTreeImage(tree) },
          { icon: "🙈", label: "나무 거두기", danger: true, onClick: () => setConfirm(true) },
        ]}
      />
      {thanksOpen && (
        <ThanksForm
          initial={tree.thanksMessage}
          friendCount={new Set(tree.ornaments.map((o) => o.author)).size}
          onSent={(m) => {
            setThanksOpen(false);
            onThanksSent(m);
          }}
        />
      )}
      {confirm && (
        <div className={card}>
          <b>나무를 거둘까요?</b>
          <p className="mt-1.5 text-sm text-black/55">
            숲에서 내 나무가 사라지고 추억으로 간직돼요. 이미 열린 대화방은 그대로 남아요.
            25일까지는 다시 심을 수 있어요.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              className="text-forest flex min-h-12 flex-1 items-center justify-center rounded-2xl bg-[#f5f7f4] font-bold"
              onClick={() => setConfirm(false)}
            >
              취소
            </button>
            <button
              type="button"
              className={`${btn.primary} flex-1`}
              onClick={async () => {
                await withdrawTree();
                onChanged();
              }}
            >
              거두기
            </button>
          </div>
        </div>
      )}
    </>
  );
}
