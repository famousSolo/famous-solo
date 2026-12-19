import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * 현재 로그인한 사용자 (서버 컴포넌트·라우트 핸들러·서버 액션에서 사용).
 * 로그인 안 했으면 null. 익명 사용자(롤링페이퍼 작성 친구)는 is_anonymous = true.
 */
export async function getCurrentUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
}

/** 카카오 로그인이 필요한 페이지에서 사용. 안 했으면 로그인 후 돌아오도록 /login 으로 보낸다. */
export async function requireKakaoUser(returnTo: string) {
  const user = await getCurrentUser();
  if (!user || user.is_anonymous) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}
