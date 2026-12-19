"use client";

import Link from "next/link";
import { AppBar } from "@/components/sosol/AppBar";
import { BottomCTA, btn } from "@/components/sosol/BottomCTA";
import { DevPhase } from "@/components/sosol/DevPhase";
import { SnowGlobe } from "@/components/sosol/SnowGlobe";
import { toast, Toaster } from "@/components/sosol/Toast";
import { useRedirectIfLoggedIn } from "@/lib/auth/useCurrentUser";

const STEPS = [
  { title: "내 트리 링크 공유하기", sub: "친구들에게 한 마디를 부탁해요" },
  { title: "몰래 도착한 글 기다리기", sub: "이브 전에는 개수만 볼 수 있어요" },
  { title: "이브 자정에 함께 열기", sub: "원하면 숲에서 새 인연도 만나요" },
];
const DEMO_BOXES = Array.from({ length: 7 }, () => ({}));

export function LandingScreen() {
  // 로그인한 사람은 바로 내 트리로
  useRedirectIfLoggedIn("/tree");

  return (
    <>
      <AppBar brand />
      <main className="px-5 pt-4.5 text-center">
        <span className="border-gold/35 bg-gold/10 text-gold inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold tracking-wider">
          ✦ 2026 CHRISTMAS STORY
        </span>
        <h1 className="mt-2.5 mb-2 text-[clamp(27px,7.5vw,34px)] leading-[1.24] font-extrabold tracking-[-0.045em]">
          친구들이 보는 나는
          <br />
          어떤 사람일까?
        </h1>
        <p className="text-snow/75 mx-auto max-w-[310px] text-[15px] leading-relaxed">
          친구들의 마음이 담긴 선물,
          <br />
          <b className="text-snow">크리스마스 이브 0시</b>에 열어보세요.
        </p>
        <div className="relative mx-auto max-w-[224px]">
          <SnowGlobe
            items={DEMO_BOXES}
            sealed
            label="2026 크리스마스"
            showControls={false}
            hint="스노우볼을 쓸어서 흔들어보세요"
            onTap={() => toast("친구들의 글은 이브 0시에 열려요 🎁")}
          />
        </div>
        <p className="text-snow/75 mx-0.5 mt-2 mb-1.5 text-left text-[13px] font-bold">
          이렇게 시작해요
        </p>
        <ol className="mb-2 rounded-[18px] border border-white/10 bg-white/5 px-3.5 py-0.5 text-left">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="flex items-center gap-3 border-white/10 py-2.5 [&+&]:border-t"
            >
              <span className="bg-gold/15 text-gold grid size-[34px] shrink-0 place-items-center rounded-xl text-base">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <b className="block text-sm">{s.title}</b>
                <span className="text-snow/75 block text-xs leading-snug">{s.sub}</span>
              </div>
            </li>
          ))}
        </ol>
      </main>
      <BottomCTA>
        <Link href="/tree" className={btn.primary}>
          내 트리 만들기 <span aria-hidden>→</span>
        </Link>
        <p className="text-snow/60 mt-1.5 text-center text-[13px]">
          자기소개도, 사진도 필요 없어요
        </p>
      </BottomCTA>
      <Toaster />
      <DevPhase />
    </>
  );
}
