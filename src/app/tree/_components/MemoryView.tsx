"use client";

import { useState } from "react";
import { btn, card } from "@/components/sosol/BottomCTA";
import { MenuList } from "@/components/sosol/MenuList";
import { SnowGlobe } from "@/components/sosol/SnowGlobe";
import type { MyTree } from "../data";
import { saveTreeImage } from "./KeepView";
import { Chips, ThanksForm } from "./parts";
import { makeShareImage } from "./share-image";

/** M-01 추억 모드 (12/26~): 모두 소장으로. 한 번이라도 심었던 사람은 숲 리포트 */
export function MemoryView({
  tree,
  onRead,
  onThanksSent,
}: {
  tree: MyTree;
  onRead: (start: number) => void;
  onThanksSent: (m: string) => void;
}) {
  const [thanksOpen, setThanksOpen] = useState(false);
  const r = tree.report;
  return (
    <>
      <p className="text-snow/50 text-[13px]">2026 크리스마스 · 숲이 닫혔어요</p>
      <h1 className="mt-1 mb-2 text-[28px] leading-[1.28] font-extrabold tracking-[-0.045em]">
        {tree.nickname}의 트리
      </h1>
      <Chips items={tree.keywords} />
      <SnowGlobe
        items={tree.ornaments.map((o) => ({ recommend: o.cupidStamp, secret: o.isSecret }))}
        label={`2026 · ${tree.nickname}`}
        hint="쪽지를 누르면 열려요"
        onTap={(_, i) => onRead(i)}
      />
      {r && (
        <div className={card}>
          <b>🌲 올해 나의 크리스마스 숲</b>
          <div className="mt-3.5 mb-1.5 flex divide-x divide-black/10 text-center">
            {(
              [
                ["단 별", r.starsGiven],
                ["매칭", r.matches],
                ["나눈 대화", r.messages],
              ] as const
            ).map(([label, v]) => (
              <div key={label} className="flex-1">
                <b className="block text-[28px] font-extrabold tabular-nums">{v}</b>
                <span className="text-muted text-[13px]">{label}</span>
              </div>
            ))}
          </div>
          <button
            type="button"
            className={`${btn.gold} mt-2`}
            onClick={() =>
              makeShareImage({
                eyebrow: "올해 나의 크리스마스 숲",
                title: `${tree.nickname}의 숲 리포트`,
                keywords: tree.keywords,
                stats: [
                  ["단 별", r.starsGiven],
                  ["매칭", r.matches],
                  ["나눈 대화", r.messages],
                ],
              })
            }
          >
            숲 리포트 이미지 저장
          </button>
        </div>
      )}
      <MenuList
        items={[
          {
            icon: "📖",
            label: "한 장씩 넘겨 읽기",
            meta: `${tree.ornaments.length}개`,
            onClick: () => onRead(0),
            disabled: !tree.ornaments.length,
          },
          {
            icon: "💌",
            label: "친구들에게 고마워요 보내기",
            meta: tree.thanksMessage ? "보냄" : undefined,
            onClick: () => setThanksOpen(true),
            disabled: !tree.ornaments.length,
          },
          { icon: "🖼", label: "이미지로 저장", onClick: () => saveTreeImage(tree) },
          ...(tree.hasMatches
            ? [{ icon: "💬", label: "대화방 가기", meta: "계속 대화할 수 있어요", href: "/chat" }]
            : []),
          { icon: "🎁", label: "엽서·액자로 받기", meta: "준비 중", disabled: true },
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
    </>
  );
}
