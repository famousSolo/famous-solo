"use client";

import { useState } from "react";
import { card } from "@/components/sosol/BottomCTA";
import { MenuList } from "@/components/sosol/MenuList";
import { SnowGlobe } from "@/components/sosol/SnowGlobe";
import { toast } from "@/components/sosol/Toast";
import { withdrawTree, type MyTree } from "../data";
import { saveTreeImage } from "./KeepView";
import { Chips, ThanksForm, TreeHead } from "./parts";

/**
 * G-01 공개 홈: 숲에서 보이는 내 모습 (받은 별 개수는 보여주지 않음).
 * "숲에 공개" 스위치를 끄면 바로 숲에서 내려간다 (대화방은 유지, 25일까지 다시 켤 수 있음).
 */
export function PublicView({
  tree,
  onRead,
  onThanksSent,
  onChanged,
}: {
  tree: MyTree;
  onRead: (start: number) => void;
  onThanksSent: (m: string) => void;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [thanksOpen, setThanksOpen] = useState(false);
  const p = tree.planted!;
  return (
    <>
      <TreeHead
        nickname={tree.nickname}
        published
        busy={busy}
        onToggle={async (on) => {
          if (on) return;
          setBusy(true);
          try {
            await withdrawTree();
            toast("숲에서 비공개로 바꿨어요");
            onChanged();
          } catch (e) {
            toast(e instanceof Error ? e.message : "문제가 생겼어요", 4000);
          } finally {
            setBusy(false);
          }
        }}
      />
      <Chips items={tree.keywords} />
      <SnowGlobe
        items={tree.ornaments.map((o) => ({ recommend: o.cupidStamp, secret: o.isSecret }))}
        label={`2026 · ${tree.nickname}`}
        hint="쪽지를 누르면 열려요"
        onTap={(_, i) => onRead(i)}
      />
      <div className={card}>
        <p className="text-muted mb-1.5 text-[13px]">숲에서 다른 사람에게 보이는 모습</p>
        <b className="mb-1.5 block text-lg">{tree.nickname}</b>
        <div className="flex flex-wrap gap-1.5">
          {p.keywords.map((k) => (
            <span
              key={k}
              className="rounded-full bg-[#e6f2d6] px-3 py-1 text-[13px] font-semibold text-[#2d4a35]"
            >
              {k}
            </span>
          ))}
        </div>
        {p.ornaments.map((o) => (
          <div key={o.id} className="mt-2.5 border-t border-dashed border-black/10 pt-2.5">
            <p className="text-muted text-[13px]">{o.question}</p>
            <p>{o.answer}</p>
          </div>
        ))}
      </div>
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
            onClick: () => onRead(0),
          },
          {
            icon: "💌",
            label: "친구들에게 고마워요 보내기",
            meta: tree.thanksMessage ? "보냄" : undefined,
            onClick: () => setThanksOpen(true),
          },
          { icon: "🖼", label: "이미지로 저장", onClick: () => saveTreeImage(tree) },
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
