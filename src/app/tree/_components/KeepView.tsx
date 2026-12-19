"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MenuList } from "@/components/sosol/MenuList";
import { SnowGlobe } from "@/components/sosol/SnowGlobe";
import { toast } from "@/components/sosol/Toast";
import { MIN_ORNAMENTS_TO_PLANT } from "@/lib/questions";
import { replantTree, type MyTree } from "../data";
import { Chips, ThanksForm, TreeHead } from "./parts";
import { makeShareImage } from "./share-image";

const BANNER_KEY = "sosol-hide-forest-banner";

/**
 * K-01 소장 홈: 데이팅 요소 없이 기념품처럼. 숲은 25일까지 열려 있다는 작은 배너만.
 * "숲에 공개" 스위치를 켜면 전에 심었던 설정으로 다시 심고, 처음이면 심기 화면으로 간다.
 */
export function KeepView({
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
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [thanksOpen, setThanksOpen] = useState(false);
  const [banner, setBanner] = useState(false);
  useEffect(() => {
    let hidden = false;
    try {
      hidden = !!localStorage.getItem(BANNER_KEY);
    } catch {
      // 무시
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소 값을 읽은 뒤 한 번 반영
    setBanner(!hidden && tree.ornaments.length >= MIN_ORNAMENTS_TO_PLANT);
  }, [tree.ornaments.length]);

  const friends = new Set(tree.ornaments.map((o) => o.author)).size;
  return (
    <>
      <TreeHead
        nickname={tree.nickname}
        published={false}
        busy={busy}
        onToggle={async (on) => {
          if (!on) return;
          if (tree.ornaments.length < MIN_ORNAMENTS_TO_PLANT) {
            toast(`글이 ${MIN_ORNAMENTS_TO_PLANT}개 이상 있어야 숲에 심을 수 있어요`);
            return;
          }
          setBusy(true);
          try {
            if (await replantTree()) {
              toast("숲에 다시 공개했어요");
              onChanged();
            } else router.push("/plant");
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
          {
            icon: "🖼",
            label: "이미지로 저장",
            meta: "스토리 크기",
            onClick: () => saveTreeImage(tree),
          },
          { icon: "🎁", label: "엽서·액자로 받기", meta: "준비 중", disabled: true },
        ]}
      />
      {thanksOpen && (
        <ThanksForm
          initial={tree.thanksMessage}
          friendCount={friends}
          onSent={(m) => {
            setThanksOpen(false);
            onThanksSent(m);
          }}
        />
      )}
      {banner && (
        <div className="bg-forest-light/60 text-snow/70 my-3.5 flex items-center gap-2.5 rounded-2xl py-3.5 pr-3.5 pl-4 text-sm">
          숲은 25일까지 열려요
          <Link href="/plant" className="text-gold ml-auto font-bold whitespace-nowrap">
            심어보기 ›
          </Link>
          <button
            type="button"
            aria-label="닫기"
            className="text-snow/40 p-1"
            onClick={() => {
              try {
                localStorage.setItem(BANNER_KEY, "1");
              } catch {
                // 무시
              }
              setBanner(false);
            }}
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}

export function saveTreeImage(tree: MyTree) {
  return makeShareImage({
    eyebrow: "2026 크리스마스",
    title: `친구들이 말하는 ${tree.nickname}`,
    keywords: tree.keywords,
    quotes: tree.ornaments.filter((o) => !o.isSecret).map((o) => o.answer),
  });
}
