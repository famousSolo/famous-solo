import "server-only";
import { createHash, randomBytes } from "node:crypto";

/**
 * 카카오 로그인을 Supabase의 OAuth 기능 대신 직접 처리한다.
 * Supabase OAuth는 이메일·프로필 사진 동의를 항상 요구하기 때문에,
 * 우리는 OIDC로 닉네임만 받아 ID 토큰을 Supabase(signInWithIdToken)에 넘긴다.
 */

const AUTHORIZE_URL = "https://kauth.kakao.com/oauth/authorize";
const TOKEN_URL = "https://kauth.kakao.com/oauth/token";

export const KAKAO_STATE_COOKIE = "kakao_oauth_state";
export const KAKAO_NONCE_COOKIE = "kakao_oauth_nonce";
export const KAKAO_NEXT_COOKIE = "kakao_oauth_next";

function env(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} 환경 변수가 없습니다 (.env.local 확인)`);
  return value;
}

export function kakaoRedirectUri(origin: string) {
  return `${origin}/auth/kakao/callback`;
}

export function randomToken() {
  return randomBytes(32).toString("base64url");
}

/** 카카오에는 해시된 nonce를, Supabase에는 원본 nonce를 넘긴다 (Supabase가 해시해서 비교). */
export function hashNonce(nonce: string) {
  return createHash("sha256").update(nonce).digest("hex");
}

export function buildAuthorizeUrl({
  origin,
  state,
  nonce,
}: {
  origin: string;
  state: string;
  nonce: string;
}) {
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("client_id", env("SUPABASE_AUTH_EXTERNAL_KAKAO_CLIENT_ID"));
  url.searchParams.set("redirect_uri", kakaoRedirectUri(origin));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid profile_nickname");
  url.searchParams.set("state", state);
  url.searchParams.set("nonce", hashNonce(nonce));
  return url;
}

/** 인가 코드를 ID 토큰으로 바꾼다. */
export async function exchangeCodeForIdToken({ origin, code }: { origin: string; code: string }) {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: env("SUPABASE_AUTH_EXTERNAL_KAKAO_CLIENT_ID"),
      client_secret: env("SUPABASE_AUTH_EXTERNAL_KAKAO_SECRET"),
      redirect_uri: kakaoRedirectUri(origin),
      code,
    }),
    cache: "no-store",
  });

  const data = (await res.json()) as { id_token?: string; error?: string; error_code?: string };
  if (!res.ok || !data.id_token) {
    throw new Error(`카카오 토큰 교환 실패: ${data.error_code ?? data.error ?? res.status}`);
  }
  return data.id_token;
}

/** 오픈 리다이렉트 방지: 내부 경로만 허용 */
export function safeNext(next: string | null | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}
