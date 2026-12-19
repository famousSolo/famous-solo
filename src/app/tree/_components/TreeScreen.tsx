"use client";

import { useCallback, useEffect, useState } from "react";
import { AppBar } from "@/components/sosol/AppBar";
import { LinkIcon } from "@/components/sosol/icons";
import { TabBar } from "@/components/sosol/TabBar";
import { toast, Toaster } from "@/components/sosol/Toast";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { chooseKeep, getMyTree, readAllKey, type MyTree } from "../data";
import { ChoiceView } from "./ChoiceView";
import { KeepView } from "./KeepView";
import { MemoryView } from "./MemoryView";
import { PublicView } from "./PublicView";
import { Reader } from "./Reader";
import { SealedView } from "./SealedView";

/** 상태별 화면 전환 + 한 장씩 읽기 오버레이 */
export function TreeScreen() {
  const user = useCurrentUser("/tree");
  const [tree, setTree] = useState<MyTree | null>(null);
  const [reading, setReading] = useState<{ start: number; afterChoose: boolean } | null>(null);
  const [readAll, setReadAll] = useState(false);

  const load = useCallback(async () => {
    let t: MyTree | null;
    try {
      t = await getMyTree();
    } catch {
      toast("내 트리를 불러오지 못했어요. 잠시 후 다시 시도해 주세요", 4000);
      return;
    }
    setTree(t);
    if (!t) return;
    let done = false;
    try {
      done = !!localStorage.getItem(readAllKey(t.treeId));
    } catch {
      // 무시
    }
    setReadAll(done);
    // 개봉 후 처음 들어오면 바로 한 장씩 읽기
    if (t.state === "unopened" && !done && t.ornaments.length)
      setReading({ start: 0, afterChoose: true });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 처음 한 번 데이터 불러오기
    if (user) void load();
  }, [user, load]);

  const shareLink = async () => {
    if (!tree) return;
    const link = `${process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin}/t/${tree.slug}`;
    // TODO: 로드맵 "카카오톡 공유" 붙일 자리
    if (navigator.share) {
      navigator
        .share({
          title: "나무랄데 없는 사람",
          text: "친구들이 보는 나는? 내 트리에 한 마디 남겨줘 🎄",
          url: link,
        })
        .catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      toast("링크를 복사했어요! 단톡방에 붙여넣어 주세요");
    } catch {
      toast(link, 4000);
    }
  };

  const markReadAll = () => {
    if (!tree) return;
    try {
      localStorage.setItem(readAllKey(tree.treeId), "1");
    } catch {
      // 무시
    }
    setReadAll(true);
  };

  let body = null;
  if (tree && reading) {
    body = (
      <Reader
        ornaments={tree.ornaments}
        start={reading.start}
        doneLabel={reading.afterChoose ? "다 읽었어요" : "돌아가기"}
        onDone={() => {
          if (reading.afterChoose) markReadAll();
          setReading(null);
          scrollTo(0, 0);
        }}
      />
    );
  } else if (tree) {
    const read = (start = 0) => setReading({ start, afterChoose: false });
    const thanks = (m: string) => setTree({ ...tree, thanksMessage: m });
    switch (tree.state) {
      case "sealed":
        body = <SealedView tree={tree} onShare={shareLink} />;
        break;
      case "unopened":
        body = (
          <ChoiceView
            tree={tree}
            onReread={() => setReading({ start: 0, afterChoose: !readAll })}
            onKeep={async () => {
              await chooseKeep();
              await load();
            }}
          />
        );
        break;
      case "keep":
        body = <KeepView tree={tree} onRead={read} onThanksSent={thanks} onChanged={load} />;
        break;
      case "public":
        body = <PublicView tree={tree} onRead={read} onThanksSent={thanks} onChanged={load} />;
        break;
      case "memory":
        body = <MemoryView tree={tree} onRead={read} onThanksSent={thanks} />;
        break;
    }
  }

  return (
    <>
      <AppBar
        brand
        right={
          <button
            type="button"
            aria-label="내 트리 링크 복사"
            className="grid size-11 place-items-center rounded-xl active:bg-white/10"
            onClick={shareLink}
          >
            <LinkIcon className="size-6" />
          </button>
        }
      />
      <main className="px-5 pt-3 pb-8">{body}</main>
      <TabBar active="tree" />
      <Toaster />
    </>
  );
}
