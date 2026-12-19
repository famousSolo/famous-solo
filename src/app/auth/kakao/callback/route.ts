import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  exchangeCodeForIdToken,
  KAKAO_NEXT_COOKIE,
  KAKAO_NONCE_COOKIE,
  KAKAO_STATE_COOKIE,
  safeNext,
} from "@/lib/auth/kakao";
import { createClient } from "@/lib/supabase/server";

/** 카카오에서 돌아오면 ID 토큰을 받아 Supabase 세션을 만든다. */
export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const cookieStore = await cookies();

  const savedState = cookieStore.get(KAKAO_STATE_COOKIE)?.value;
  const nonce = cookieStore.get(KAKAO_NONCE_COOKIE)?.value;
  const next = safeNext(cookieStore.get(KAKAO_NEXT_COOKIE)?.value);
  for (const name of [KAKAO_STATE_COOKIE, KAKAO_NONCE_COOKIE, KAKAO_NEXT_COOKIE]) {
    cookieStore.delete({ name, path: "/auth/kakao" });
  }

  const fail = (reason: string) => {
    console.error(`[kakao login] ${reason}`);
    return NextResponse.redirect(`${origin}/login?error=auth`);
  };

  // 사용자가 동의 화면에서 취소한 경우
  if (searchParams.get("error")) return fail(`kakao error: ${searchParams.get("error")}`);

  const code = searchParams.get("code");
  const state = searchParams.get("state");
  if (!code || !state || !savedState || !nonce || state !== savedState) {
    return fail("state mismatch or missing code");
  }

  try {
    const idToken = await exchangeCodeForIdToken({ origin, code });
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithIdToken({
      provider: "kakao",
      token: idToken,
      nonce,
    });
    if (error) return fail(`supabase: ${error.message}`);
  } catch (e) {
    return fail(e instanceof Error ? e.message : String(e));
  }

  return NextResponse.redirect(`${origin}${next}`);
}
