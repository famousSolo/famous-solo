import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  buildAuthorizeUrl,
  KAKAO_NEXT_COOKIE,
  KAKAO_NONCE_COOKIE,
  KAKAO_STATE_COOKIE,
  randomToken,
  safeNext,
} from "@/lib/auth/kakao";

/** 카카오 로그인 시작: state/nonce를 쿠키에 담고 카카오 인가 화면으로 보낸다. */
export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const state = randomToken();
  const nonce = randomToken();

  const cookieStore = await cookies();
  const options = {
    httpOnly: true,
    secure: origin.startsWith("https://"),
    sameSite: "lax" as const,
    path: "/auth/kakao",
    maxAge: 60 * 10,
  };
  cookieStore.set(KAKAO_STATE_COOKIE, state, options);
  cookieStore.set(KAKAO_NONCE_COOKIE, nonce, options);
  cookieStore.set(KAKAO_NEXT_COOKIE, safeNext(searchParams.get("next")), options);

  return NextResponse.redirect(buildAuthorizeUrl({ origin, state, nonce }));
}
