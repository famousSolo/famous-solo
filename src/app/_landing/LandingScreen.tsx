"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppBar } from "@/components/sosol/AppBar";
import { BottomCTA, btn } from "@/components/sosol/BottomCTA";
import { DevPhase } from "@/components/sosol/DevPhase";
import { SnowGlobe } from "@/components/sosol/SnowGlobe";
import { toast, Toaster } from "@/components/sosol/Toast";
import { db } from "@/lib/mock/db";

const STEPS = [
  { icon: "🔗", title: "내 트리 링크를 단톡방에 공유", sub: "가입은 카카오 로그인 하나면 돼요" },
  { icon: "🤫", title: "친구들이 몰래 글을 남겨요", sub: "나는 이브 전까지 개수만 볼 수 있어요" },
  {
    icon: "🎁",
    title: "12월 24일 0시, 모두 함께 개봉",
    sub: "원하면 숲에 트리를 심고 새 인연도 만나요",
  },
];
const DEMO_BOXES = Array.from({ length: 7 }, () => ({}));

export function LandingScreen() {
  const router = useRouter();
  useEffect(() => {
    // TODO(DB): 서버에서 getCurrentUser() 로 확인해 로그인한 사람은 /tree 로 redirect
    if (db().session) router.replace("/tree");
  }, [router]);

  return (
    <>
      <AppBar brand />
      <main className="px-5 pt-3">
        <p className="text-snow/70 text-[13px] font-semibold">2026 크리스마스 한정</p>
        <h1 className="mt-2 text-[30px] leading-tight font-extrabold tracking-tight">
          친구들이 보는 나는
          <br />
          어떤 사람일까?
        </h1>
        <p className="text-snow/70 mt-2 text-[15px]">
          친구들이 남긴 글은 <b className="text-snow">크리스마스 이브 0시</b>에 열려요.
        </p>
        <SnowGlobe
          items={DEMO_BOXES}
          sealed
          label="2026 크리스마스"
          showControls={false}
          hint="스노우볼을 손가락으로 쓸어서 흔들어보세요"
          onTap={() => toast("친구들의 글은 이브 0시에 열려요 🎁")}
        />
        <ul className="bg-forest-light/60 my-4 divide-y divide-white/10 rounded-[18px] px-4 py-1.5">
          {STEPS.map((s) => (
            <li key={s.title} className="flex items-center gap-3 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-white/5 text-[19px]">
                {s.icon}
              </span>
              <div>
                <b className="block text-[15px]">{s.title}</b>
                <span className="text-snow/60 text-[13px]">{s.sub}</span>
              </div>
            </li>
          ))}
        </ul>
      </main>
      <BottomCTA>
        <Link href="/tree" className={btn.primary}>
          내 트리 만들기
        </Link>
        <p className="text-snow/45 mt-2 text-center text-[13px]">자기소개도, 사진도 필요 없어요</p>
      </BottomCTA>
      <Toaster />
      <DevPhase />
    </>
  );
}
