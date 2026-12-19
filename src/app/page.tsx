import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { getPhase, SCHEDULE, type Phase } from "@/lib/schedule";

const PHASE_COPY: Record<Phase, string> = {
  before: "12월 1일부터 친구들에게 롤링페이퍼를 부탁할 수 있어요.",
  writing: "친구들이 써준 글은 이브 자정까지 봉인돼요. 지금 트리를 만들고 링크를 공유해 보세요.",
  waiting: "곧 자정이에요. 모두의 선물 상자가 함께 열려요.",
  forest: "선물 상자가 열렸어요. 숲은 12월 25일까지 열려 있어요.",
  closed: "올해 숲은 닫혔어요. 매칭된 대화방은 계속 이용할 수 있어요.",
};

/** 현재 시각에 따라 바뀌는 문구는 요청 시점에 렌더링한다. */
async function PhaseCopy() {
  await io();
  return <>{PHASE_COPY[getPhase()]}</>;
}

export default function Home() {
  const unseal = SCHEDULE.unsealAt.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    hour: "numeric",
  });

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <p className="text-gold text-sm tracking-widest">꽝 없는 크리스마스 데이팅</p>
      <h1 className="text-4xl font-bold">소문난 솔로</h1>
      <p className="text-snow/80 leading-relaxed">
        자기소개는 친구들이 대신 써줘요.
        <br />
        <Suspense fallback={null}>
          <PhaseCopy />
        </Suspense>
      </p>
      <Link
        href="/login"
        className="bg-gold text-forest w-full rounded-2xl px-6 py-4 font-semibold"
      >
        내 트리 만들기
      </Link>
      <p className="text-snow/50 text-xs">동시 개봉: {unseal}</p>
    </main>
  );
}
