"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Phase } from "@/lib/schedule";
import { resetMockDB } from "@/lib/mock/db";
import { currentPhase, setPhaseOverride } from "@/lib/mock/state";

const PHASES: [Phase, string][] = [
  ["writing", "작성 기간"],
  ["waiting", "대기실"],
  ["forest", "이브 개봉"],
  ["closed", "숲 닫힘"],
];

/**
 * 개발 전용: 날짜 단계를 바꿔서 화면을 확인하는 버튼 (배포 빌드에서는 안 보임).
 * DB 연동 후에는 NEXT_PUBLIC_FAKE_NOW 를 쓰면 된다 (AGENTS.md).
 */
export function DevPhase() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소 값을 읽은 뒤 한 번 반영
    setPhase(currentPhase());
  }, []);
  if (process.env.NODE_ENV === "production") return null;

  return (
    <div className="fixed top-[42%] left-[max(0px,calc(50vw-14rem))] z-[999] text-xs">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="rounded-r-lg bg-black px-2 py-1 font-mono text-green-400 opacity-40"
      >
        DEV
      </button>
      {open && (
        <div className="absolute top-8 left-0 w-60 rounded-xl bg-neutral-900 p-3 text-neutral-200">
          <p className="mb-1 font-bold">개발용 날짜 바꾸기</p>
          <div className="flex flex-wrap gap-1">
            {PHASES.map(([p, name]) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPhaseOverride(p);
                  setPhase(p);
                  router.refresh();
                  window.location.reload();
                }}
                className={`rounded px-2 py-1 ${phase === p ? "bg-green-700" : "bg-neutral-700"}`}
              >
                {name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPhaseOverride(null);
                window.location.reload();
              }}
              className="rounded bg-neutral-700 px-2 py-1"
            >
              실제 날짜
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              resetMockDB();
              router.push("/");
              router.refresh();
            }}
            className="mt-2 rounded bg-neutral-700 px-2 py-1"
          >
            가짜 데이터 초기화
          </button>
        </div>
      )}
    </div>
  );
}
