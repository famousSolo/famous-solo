import Link from "next/link";
import type { ReactNode } from "react";
import { btn } from "@/components/sosol/BottomCTA";

/** 숲에 들어갈 수 없을 때 보여주는 화면들 (K-02 숲 입구 포함) */
export function ForestMessage({
  emoji,
  title,
  sub,
  children,
}: {
  emoji: string;
  title: ReactNode;
  sub: ReactNode;
  children?: ReactNode;
}) {
  return (
    <main className="px-5 pt-16 text-center">
      <div className="text-6xl">{emoji}</div>
      <h1 className="mt-3 text-[28px] leading-[1.28] font-extrabold tracking-[-0.045em]">
        {title}
      </h1>
      <p className="text-snow/70 mt-2 mb-6">{sub}</p>
      {children}
    </main>
  );
}

/** K-02: 소장한 사람은 숲을 구경할 수 없다 (공개한 사람만 일방적으로 보이는 일을 막음) */
export function ForestEntrance({ count }: { count: number }) {
  return (
    <ForestMessage
      emoji="🌲🌲🌲"
      title={
        <>
          숲에 {count.toLocaleString()}그루가
          <br />
          심어져 있어요
        </>
      }
      sub={
        <>
          숲은 트리를 심은 사람만 들어갈 수 있어요.
          <br />
          서로 보이는 사람끼리만 구경해요.
        </>
      }
    >
      <Link href="/plant" className={btn.gold}>
        🌲 내 트리 심기
      </Link>
      <p className="text-snow/50 mt-2 text-[13px]">25일 23:59까지 · 심어도 고른 글만 공개돼요</p>
    </ForestMessage>
  );
}
