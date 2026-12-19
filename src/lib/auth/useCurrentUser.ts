"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { setDemoSession } from "@/lib/my-state";
import { createClient } from "@/lib/supabase/client";

export type CurrentUser = { id: string; nickname: string };

/**
 * 카카오 로그인한 사용자 (클라이언트 컴포넌트용). 확인 전에는 null.
 * 로그인 안 했거나 익명 사용자(롤링페이퍼 쓰는 친구)면 로그인 후 돌아오도록 /login 으로 보낸다.
 * 체험 계정(로그인 화면의 "체험 계정으로 둘러보기")도 같은 세션으로 인정된다.
 */
export function useCurrentUser(returnTo: string) {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    let cancelled = false;
    void resolveCurrentUser().then((me) => {
      if (cancelled) return;
      if (me) setUser(me);
      else router.replace(`/login?next=${encodeURIComponent(returnTo)}`);
    });
    return () => {
      cancelled = true;
    };
  }, [router, returnTo]);

  return user;
}

/** 로그인한 사람이면 다른 곳으로 보낸다 (랜딩 → /tree 등). 로그인 안 했으면 그대로 둔다. */
export function useRedirectIfLoggedIn(to: string) {
  const router = useRouter();
  useEffect(() => {
    let cancelled = false;
    void resolveCurrentUser().then((me) => {
      if (!cancelled && me) router.replace(to);
    });
    return () => {
      cancelled = true;
    };
  }, [router, to]);
}

async function isDemo() {
  const { data } = await createClient().rpc("am_i_demo");
  return data === true;
}

/** 현재 로그인 사용자 (익명 친구 제외, 체험 계정 포함). 없으면 null */
async function resolveCurrentUser(): Promise<CurrentUser | null> {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  const authUser = data.user;
  if (!authUser) return null;
  // 익명 세션은 체험 계정일 때만 로그인한 사람으로 인정한다 (롤링페이퍼 쓰는 친구는 아님)
  const demo = authUser.is_anonymous ? await isDemo() : authUser.app_metadata?.demo === true;
  setDemoSession(demo);
  if (authUser.is_anonymous && !demo) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("nickname")
    .eq("id", authUser.id)
    .maybeSingle();
  return { id: authUser.id, nickname: profile?.nickname ?? "솔로" };
}
