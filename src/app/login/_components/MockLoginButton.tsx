"use client";

import { useRouter } from "next/navigation";
import { mockKakaoLogin } from "@/lib/mock/seed";

/** 개발 전용: 카카오 키 없이 가짜 사용자로 로그인 (가짜 친구 글·숲 데이터도 같이 만들어짐) */
export function MockLoginButton({ next }: { next: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="text-snow/60 mx-auto mt-2 block p-2 text-sm underline underline-offset-4"
      onClick={() => {
        mockKakaoLogin("지민");
        router.push(next);
      }}
    >
      개발용 가짜 로그인 (지민)
    </button>
  );
}
