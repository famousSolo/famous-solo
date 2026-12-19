"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { btn } from "@/components/sosol/BottomCTA";
import { TabBar } from "@/components/sosol/TabBar";
import { toast, Toaster } from "@/components/sosol/Toast";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { getForest, getForestCount, giveStar, type ForestData, type ForestTree } from "../data";
import { recommend, type GuideResult } from "../guide";
import { AGE_LABEL, Filter, type Filters } from "./Filter";
import { ForestEntrance, ForestMessage } from "./ForestEntrance";
import type { EngineController } from "./forest-engine";
import { RudolfSheet } from "./RudolfSheet";
import { TreeCard } from "./TreeCard";
import { TreeList } from "./TreeList";

type Sheet = { kind: "card"; treeId: string } | { kind: "guide"; pinned: boolean } | null;

export function ForestScreen() {
  const user = useCurrentUser("/forest");
  const [data, setData] = useState<ForestData | null>(null);
  const [count, setCount] = useState(0);
  const [trees, setTrees] = useState<ForestTree[]>([]);
  const [starsLeft, setStarsLeft] = useState(0);
  const [sheet, setSheetState] = useState<Sheet>(null);
  const sheetRef = useRef<Sheet>(null);
  const setSheet = useCallback((s: Sheet) => {
    sheetRef.current = s;
    setSheetState(s);
  }, []);
  const [filters, setFilters] = useState<Filters>({
    age: "",
    region: "",
    gender: "",
    keywords: [],
  });
  const [filterOpen, setFilterOpen] = useState(false);
  const filterOpenRef = useRef(false);
  const [emotesOpen, setEmotesOpen] = useState(false);
  const emotesRef = useRef(false);
  const [listMode, setListMode] = useState<"all" | "guide" | null>(null);
  const [guide, setGuide] = useState<{ reply: string; results: GuideResult[] } | null>(null);
  const [thinking, setThinking] = useState(false);
  const [tour, setTour] = useState<{ text: string; canNext: boolean } | null>(null);
  const [engineReady, setEngineReady] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const joy = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const engine = useRef<EngineController | null>(null);

  useEffect(() => {
    filterOpenRef.current = filterOpen;
    emotesRef.current = emotesOpen;
  }, [filterOpen, emotesOpen]);

  // 데이터
  useEffect(() => {
    if (!user) return;
    getForest()
      .then((d) => {
        setData(d);
        setTrees(d.trees);
        setStarsLeft(d.starsLeft);
        setFilters((f) => ({ ...f, gender: d.seeking === "any" ? "" : d.seeking }));
        if (d.state === "keep")
          getForestCount()
            .then(setCount)
            .catch(() => undefined);
      })
      .catch(() => toast("숲을 불러오지 못했어요. 잠시 후 다시 시도해 주세요", 4000));
  }, [user]);

  const canEnter = data?.phase === "forest" && data.state === "public";

  // 게임 엔진 (Phaser 는 브라우저에서만 불러온다)
  useEffect(() => {
    if (!canEnter || !data || !host.current || !joy.current || !knob.current) return;
    let ctl: EngineController | null = null;
    let cancelled = false;
    (async () => {
      const [{ default: Phaser }, { startForest }] = await Promise.all([
        import("phaser"),
        import("./forest-engine"),
      ]);
      if (cancelled) return;
      ctl = startForest(
        Phaser,
        host.current!,
        joy.current!,
        knob.current!,
        { me: data.me, trees: data.trees },
        {
          openTree: (treeId) => setSheet({ kind: "card", treeId }),
          openGuide: () => setSheet({ kind: "guide", pinned: false }),
          closeSheets: () => setSheet(null),
          openSheet: () => sheetRef.current,
          dismissOverlays: () => {
            if (emotesRef.current) setEmotesOpen(false);
            if (filterOpenRef.current) {
              setFilterOpen(false);
              return true;
            }
            return false;
          },
          tourChanged: setTour,
          onReady: () => setEngineReady(true),
        },
      );
      engine.current = ctl;
    })();
    return () => {
      cancelled = true;
      ctl?.destroy();
      engine.current = null;
    };
  }, [canEnter, data, setSheet]);

  // 필터 / 루돌프 추천 → 불 켜기
  const matches = useCallback(
    (t: ForestTree) =>
      (!filters.age || t.ageBand === filters.age) &&
      (!filters.region || t.region === filters.region) &&
      (!filters.gender || t.gender === filters.gender) &&
      (!filters.keywords.length || filters.keywords.some((k) => t.keywords.includes(k))),
    [filters],
  );
  const guideMap = useMemo(
    () => new Map((guide?.results ?? []).map((g) => [g.treeId, g])),
    [guide],
  );
  const filterActive = !!(
    filters.age ||
    filters.region ||
    filters.gender ||
    filters.keywords.length
  );
  useEffect(() => {
    if (!engineReady) return;
    if (guideMap.size) engine.current?.setLit(new Set(guideMap.keys()));
    else if (filterActive)
      engine.current?.setLit(new Set(trees.filter(matches).map((t) => t.treeId)));
    else engine.current?.setLit(null);
  }, [engineReady, guideMap, filterActive, matches, trees]);

  const onEmote = (ev: MouseEvent<HTMLButtonElement>) => {
    engine.current?.emote(ev.currentTarget.dataset.emoji ?? "👋");
    setEmotesOpen(false);
  };
  const nextTour = () => engine.current?.nextTour();
  const stopTour = () => engine.current?.stopTour("언제든 다시 불러요!");
  const startTour = (ids: string[], idx: number) => engine.current?.startTour(ids, idx);

  async function star(treeId: string) {
    try {
      const r = await giveStar(treeId);
      setTrees((ts) => ts.map((t) => (t.treeId === treeId ? { ...t, starred: true } : t)));
      setStarsLeft(r.remaining);
      engine.current?.markStarred(treeId);
      toast(
        r.matched
          ? "💫 매칭됐어요! 대화 탭에서 이야기해 보세요"
          : "⭐ 별을 달았어요. 상대도 달면 대화방이 열려요",
        r.matched ? 5000 : 2500,
      );
    } catch (e) {
      toast(e instanceof Error ? e.message : "문제가 생겼어요");
    }
  }

  async function ask(q: string) {
    if (!data || !q.trim()) return;
    setThinking(true);
    await new Promise((r) => setTimeout(r, 700));
    // TODO: 서버 LLM 으로 바꿀 자리 (guide.ts)
    setGuide(recommend(q, trees, data.seeking === "any" ? "" : data.seeking));
    setThinking(false);
  }

  if (!data) return <TabBar active="forest" />;
  if (data.phase === "before" || data.phase === "writing" || data.phase === "waiting")
    return (
      <>
        <ForestMessage emoji="🌲" title="숲은 아직 잠들어 있어요" sub="12월 24일 0시에 열려요">
          <Link href="/waiting" className={btn.primary}>
            자정 대기실 가기
          </Link>
        </ForestMessage>
        <TabBar active="forest" />
      </>
    );
  if (data.phase === "closed")
    return (
      <>
        <ForestMessage emoji="🌙" title="올해 숲은 닫혔어요" sub="대화방은 그대로 남아 있어요">
          <Link href="/chat" className={btn.primary}>
            대화방 가기
          </Link>
        </ForestMessage>
        <TabBar active="forest" />
      </>
    );
  if (data.state === "keep")
    return (
      <>
        <ForestEntrance count={count} />
        <TabBar active="forest" />
      </>
    );
  if (data.state !== "public")
    return (
      <>
        <ForestMessage
          emoji="🎁"
          title="먼저 내 트리를 열어보세요"
          sub="친구들이 남긴 글을 읽고 나서 숲에 심을 수 있어요"
        >
          <Link href="/tree" className={btn.gold}>
            내 트리로 가기
          </Link>
        </ForestMessage>
        <TabBar active="forest" />
      </>
    );

  const openTree =
    sheet?.kind === "card" ? trees.find((t) => t.treeId === sheet.treeId) : undefined;
  const pill =
    "pointer-events-auto inline-flex h-[38px] items-center gap-1 rounded-full border border-white/10 bg-forest/75 px-3.5 text-sm font-semibold whitespace-nowrap shadow backdrop-blur";
  return (
    <div className="h-dvh overflow-hidden overscroll-none">
      <div
        ref={host}
        className="fixed top-0 bottom-[calc(62px+env(safe-area-inset-bottom))] left-1/2 w-full max-w-md -translate-x-1/2 touch-none"
      />

      {/* 미니맵 테두리 (미니맵은 Phaser 카메라) */}
      <div className="pointer-events-none fixed top-2.5 left-1/2 z-[9] w-full max-w-md -translate-x-1/2">
        <div className="relative mr-2.5 ml-auto h-[68px] w-[82px] rounded-lg border-2 border-[#e7f1e8]/70">
          <span className="bg-forest absolute -bottom-2 left-1/2 -translate-x-1/2 rounded px-1 text-[9px] font-bold tracking-widest">
            MAP
          </span>
        </div>
      </div>

      {/* 상단 */}
      <div className="pointer-events-none fixed top-2.5 left-1/2 z-10 grid w-full max-w-md -translate-x-1/2 gap-1.5 pr-[102px] pl-2.5">
        <div className="drop-shadow">
          <b className="block text-[15px]">✦ 크리스마스 숲</b>
          <span className="text-snow/70 text-[11px]">걸어서 마음을 발견해요</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className={pill}>⭐ {starsLeft}</span>
          <button
            type="button"
            className={`${pill} ${filterOpen || filterActive || guideMap.size ? "bg-gold text-gold-ink border-gold" : ""}`}
            onClick={() => setFilterOpen(!filterOpen)}
          >
            ⌕ 필터
          </button>
          <button
            type="button"
            className={`${pill} ${listMode ? "bg-gold text-gold-ink border-gold" : ""}`}
            onClick={() => {
              setListMode(listMode ? null : "all");
              setSheet(null);
            }}
          >
            {listMode ? "↩ 숲 보기" : "☷ 목록"}
          </button>
        </div>
      </div>

      {filterOpen && (
        <Filter
          filters={filters}
          onChange={setFilters}
          onReset={() => {
            setFilters({ age: "", region: "", gender: "", keywords: [] });
            setGuide(null);
          }}
          onClose={() => setFilterOpen(false)}
        />
      )}

      {tour && (
        <div className="fixed top-[94px] left-1/2 z-[11] flex w-full max-w-md -translate-x-1/2 items-center gap-2 px-2.5">
          <span className="min-w-0 flex-1 truncate rounded-xl bg-[#8b2d24]/90 px-3 py-2.5 text-sm">
            {tour.text}
          </span>
          {tour.canNext && (
            <button
              type="button"
              className="bg-gold text-gold-ink h-[38px] rounded-xl px-3 text-sm font-bold"
              onClick={nextTour}
            >
              다음 ›
            </button>
          )}
          <button
            type="button"
            className="bg-forest/85 h-[38px] rounded-xl px-3 text-sm font-bold"
            onClick={stopTour}
          >
            그만
          </button>
        </div>
      )}

      {/* 하단: 루돌프 바로가기 + 이모지 (조이스틱은 손가락을 댈 때만) */}
      {!sheet && !listMode && (
        <div className="pointer-events-none fixed bottom-[calc(76px+env(safe-area-inset-bottom))] left-1/2 z-[8] flex w-full max-w-md -translate-x-1/2 items-end justify-between px-4">
          <span className="text-snow/60 rounded-full bg-black/25 px-3 py-1.5 text-xs">
            ✥ 드래그해서 이동
          </span>
          <div className="pointer-events-auto flex flex-col items-center gap-2">
            {emotesOpen &&
              ["👋", "❤️", "😂", "🎄"].map((e) => (
                <button
                  key={e}
                  type="button"
                  data-emoji={e}
                  className="bg-forest/75 size-13 rounded-full text-2xl shadow"
                  onClick={onEmote}
                >
                  {e}
                </button>
              ))}
            <button
              type="button"
              aria-label="루돌프에게 물어보기"
              className="size-13 rounded-full bg-[#8b2d24] text-2xl shadow"
              onClick={() => setSheet({ kind: "guide", pinned: true })}
            >
              🦌
            </button>
            <button
              type="button"
              aria-label="이모지"
              className="bg-forest/75 size-13 rounded-full text-2xl shadow"
              onClick={() => setEmotesOpen(!emotesOpen)}
            >
              😊
            </button>
          </div>
        </div>
      )}

      {/* 손가락을 대고 움직일 때만 나타나는 조이스틱 (엔진이 위치를 정함) */}
      <div
        ref={joy}
        hidden
        className="pointer-events-none fixed z-[9] -mt-14 -ml-14 size-28 rounded-full border-2 border-white/30 bg-white/10"
      >
        <div
          ref={knob}
          className="absolute top-1/2 left-1/2 -mt-6 -ml-6 size-12 rounded-full bg-white/90 shadow-lg"
        />
      </div>

      {openTree && (
        <TreeCard
          tree={openTree}
          guideReason={guideMap.get(openTree.treeId)?.reason}
          canNextTour={!!tour?.canNext}
          onNextTour={nextTour}
          onStar={() => star(openTree.treeId)}
          onClose={() => setSheet(null)}
          ageLabel={AGE_LABEL}
        />
      )}
      {sheet?.kind === "guide" && (
        <RudolfSheet
          guide={guide}
          thinking={thinking}
          onAsk={ask}
          onClose={() => setSheet(null)}
          onFollow={() =>
            startTour(
              guide!.results.map((g) => g.treeId),
              0,
            )
          }
          onAsList={() => {
            setSheet(null);
            setListMode("guide");
          }}
        />
      )}
      {listMode && (
        <TreeList
          trees={
            listMode === "guide" && guide?.results.length
              ? guide.results.map((g) => trees.find((t) => t.treeId === g.treeId)!).filter(Boolean)
              : trees.filter((t) => !t.mine && matches(t))
          }
          guideMap={listMode === "guide" ? guideMap : null}
          onShowAll={() => setListMode("all")}
          onStar={star}
          onGoto={(treeId) => {
            setListMode(null);
            const ids = guide?.results.map((g) => g.treeId) ?? [];
            startTour(ids, Math.max(0, ids.indexOf(treeId)));
          }}
          ageLabel={AGE_LABEL}
        />
      )}
      <TabBar active="forest" />
      <Toaster />
    </div>
  );
}
