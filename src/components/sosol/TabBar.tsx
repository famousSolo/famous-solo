"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { myState } from "@/lib/mock/state";
import { ChatIcon, ForestIcon, TreeIcon } from "./icons";

type Tab = "tree" | "forest" | "chat";
const TABS: Record<Tab, { href: string; label: string; Icon: typeof TreeIcon }> = {
  tree: { href: "/tree", label: "내 트리", Icon: TreeIcon },
  forest: { href: "/forest", label: "숲", Icon: ForestIcon },
  chat: { href: "/chat", label: "대화", Icon: ChatIcon },
};

/**
 * 하단 탭바. 상태에 따라 보이는 탭이 다르다 (화면설계도 상태표)
 * 봉인·개봉 전: 내 트리 / 소장: +숲(입구) / 공개: +숲·대화 / 추억: 내 트리(+대화)
 */
export function TabBar({ active, dot }: { active: Tab; dot?: Tab }) {
  const [tabs, setTabs] = useState<Tab[]>([active]);
  useEffect(() => {
    // TODO(DB): myState() 대신 서버에서 상태를 계산해 props 로 내려도 된다
    const s = myState();
    const list: Tab[] = ["tree"];
    if (s.state === "keep" || s.state === "public") list.push("forest");
    if (s.state === "public" || s.hasMatches) list.push("chat");
    if (!list.includes(active)) list.push(active);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소 값을 읽은 뒤 한 번 반영
    setTabs(list);
  }, [active]);

  return (
    <>
      <div className="h-[calc(62px+env(safe-area-inset-bottom))]" />
      <nav className="fixed bottom-0 left-1/2 z-50 flex h-[calc(62px+env(safe-area-inset-bottom))] w-full max-w-md -translate-x-1/2 border-t border-white/10 bg-[#0a1a12]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        {tabs.map((k) => {
          const { href, label, Icon } = TABS[k];
          const on = k === active;
          return (
            <Link
              key={k}
              href={href}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${on ? "text-snow" : "text-snow/45"}`}
            >
              <Icon className={`size-[26px] ${on ? "text-gold" : ""}`} />
              {label}
              {dot === k && (
                <span className="bg-berry absolute top-2 right-[calc(50%-17px)] size-2 rounded-full" />
              )}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
