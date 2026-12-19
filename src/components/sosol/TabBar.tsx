"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getMyState } from "@/lib/my-state";
import { ChatIcon, ForestIcon, TreeIcon } from "./icons";

type Tab = "tree" | "forest" | "chat";
const TABS: Record<Tab, { href: string; label: string; Icon: typeof TreeIcon }> = {
  tree: { href: "/tree", label: "내 트리", Icon: TreeIcon },
  forest: { href: "/forest", label: "숲", Icon: ForestIcon },
  chat: { href: "/chat", label: "대화", Icon: ChatIcon },
};
const ALL_TABS: Tab[] = ["tree", "forest", "chat"];

/** 처음 들어왔을 때 한 번 보여주는 탭 안내 (이 기기에 봤다고 기억) */
const TOUR_KEY = "sosol-tab-tour-v1";
const TOUR: { tab: Tab; title: string; body: string; when?: string }[] = [
  {
    tab: "tree",
    title: "내 트리",
    body: "친구들이 남긴 롤링페이퍼가 모이는 곳이에요.",
    when: "이브 0시 전까지는 도착한 개수만 보여요",
  },
  {
    tab: "forest",
    title: "숲",
    body: "친구들의 글로 새 인연을 찾아요. 고른 글만 공개돼요.",
    when: "12월 24일에 트리를 심으면 열려요",
  },
  {
    tab: "chat",
    title: "대화",
    body: "숲에서 서로 별을 달면 대화방이 열려요.",
    when: "매칭된 사람이 생기면 보여요",
  },
];

/**
 * 하단 탭바. 상태에 따라 보이는 탭이 다르다 (화면설계도 상태표)
 * 봉인·개봉 전: 내 트리 / 소장: +숲(입구) / 공개: +숲·대화 / 추억: 내 트리(+대화)
 * 처음 들어오면 화면을 어둡게 깔고 탭을 하나씩 강조하며 설명한다 (안내 중에는 세 탭을 모두 보여준다).
 */
export function TabBar({ active, dot }: { active: Tab; dot?: Tab }) {
  const [tabs, setTabs] = useState<Tab[]>([active]);
  const [tour, setTour] = useState<number | null>(null);

  useEffect(() => {
    let seen = true;
    try {
      seen = !!localStorage.getItem(TOUR_KEY);
    } catch {
      // 저장소를 못 쓰면 안내를 띄우지 않는다
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소 값을 읽은 뒤 한 번 반영
    if (!seen) setTour(0);

    let cancelled = false;
    getMyState()
      .then((s) => {
        if (cancelled) return;
        const list: Tab[] = ["tree"];
        if (s.state === "keep" || s.state === "public") list.push("forest");
        if (s.state === "public" || s.hasMatches) list.push("chat");
        if (!list.includes(active)) list.push(active);
        setTabs(list);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [active]);

  const endTour = () => {
    try {
      localStorage.setItem(TOUR_KEY, "1");
    } catch {
      // 무시
    }
    setTour(null);
  };

  const touring = tour !== null;
  const shown = touring ? ALL_TABS : tabs;
  const step = touring ? TOUR[tour] : null;

  return (
    <>
      <div className="h-[calc(62px+env(safe-area-inset-bottom))]" />
      {step && (
        <TourOverlay
          step={tour!}
          total={TOUR.length}
          index={shown.indexOf(step.tab)}
          count={shown.length}
          title={step.title}
          body={step.body}
          when={step.when}
          onNext={() => (tour! < TOUR.length - 1 ? setTour(tour! + 1) : endTour())}
          onSkip={endTour}
        />
      )}
      <nav
        className={`bg-forest/95 fixed bottom-0 left-1/2 flex h-[calc(62px+env(safe-area-inset-bottom))] w-full max-w-md -translate-x-1/2 border-t border-white/10 pb-[env(safe-area-inset-bottom)] backdrop-blur-md ${touring ? "z-[61]" : "z-50"}`}
      >
        {shown.map((k) => {
          const { href, label, Icon } = TABS[k];
          const on = touring ? k === step!.tab : k === active;
          return (
            <Link
              key={k}
              href={href}
              aria-disabled={touring || undefined}
              tabIndex={touring ? -1 : undefined}
              onClick={(e) => touring && e.preventDefault()}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-opacity ${on ? "text-snow" : "text-snow/45"} ${touring && !on ? "opacity-30" : ""}`}
            >
              {touring && on && (
                <span
                  aria-hidden
                  className="border-gold absolute inset-x-2 inset-y-1.5 rounded-2xl border-2 shadow-[0_0_24px_rgba(205,230,168,.45)]"
                />
              )}
              <Icon className={`size-[26px] ${on ? "text-gold" : ""}`} />
              {label}
              {!touring && dot === k && (
                <span className="bg-berry absolute top-2 right-[calc(50%-17px)] size-2 rounded-full" />
              )}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

/** 검은 반투명 배경 + 강조한 탭 위에 뜨는 말풍선 */
function TourOverlay({
  step,
  total,
  index,
  count,
  title,
  body,
  when,
  onNext,
  onSkip,
}: {
  step: number;
  total: number;
  index: number;
  count: number;
  title: string;
  body: string;
  when?: string;
  onNext: () => void;
  onSkip: () => void;
}) {
  const last = step === total - 1;
  // 강조한 탭 가운데 (탭은 같은 폭으로 나뉨). 말풍선은 그 위에 놓되 화면 밖으로 나가지 않게 한다.
  const center = `${((index + 0.5) / count) * 100}%`;
  const BUBBLE_W = 248;
  const bubbleLeft = `clamp(12px, calc(${center} - ${BUBBLE_W / 2}px), calc(100% - ${BUBBLE_W + 12}px))`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onSkip();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSkip]);

  return (
    <div role="dialog" aria-modal="true" aria-label="탭 안내" className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-black/70" onClick={onNext} />
      {/* 높이 0 기준선(탭바 바로 위). 말풍선과 꼬리를 이 선 위에 띄운다 */}
      <div className="pointer-events-none fixed bottom-[calc(62px+env(safe-area-inset-bottom)+12px)] left-1/2 h-0 w-full max-w-md -translate-x-1/2">
        <div
          style={{ left: bubbleLeft, width: BUBBLE_W }}
          className="text-ink pointer-events-auto absolute bottom-0 rounded-2xl bg-white px-4 pt-3 pb-2.5 shadow-[0_10px_28px_rgba(0,0,0,.35)]"
        >
          <div className="flex items-center justify-between">
            <b className="text-[15px]">{title}</b>
            <span className="text-muted text-[11px] font-semibold tabular-nums">
              {step + 1} / {total}
            </span>
          </div>
          <p className="mt-0.5 text-[13px] leading-snug">{body}</p>
          {when && <p className="text-muted mt-1 text-xs leading-snug">{when}</p>}
          <div className="mt-2.5 flex items-center gap-1">
            {!last && (
              <button
                type="button"
                className="text-muted -ml-1.5 px-1.5 py-1.5 text-xs"
                onClick={onSkip}
              >
                건너뛰기
              </button>
            )}
            <button
              type="button"
              autoFocus
              className="bg-gold text-gold-ink ml-auto min-h-9 rounded-[10px] px-4 text-[13px] font-bold active:scale-[.98]"
              onClick={onNext}
            >
              {last ? "시작하기" : "다음"}
            </button>
          </div>
        </div>
        <span
          aria-hidden
          style={{ left: center }}
          className="absolute -bottom-1.5 size-3 -translate-x-1/2 rotate-45 bg-white"
        />
      </div>
    </div>
  );
}
