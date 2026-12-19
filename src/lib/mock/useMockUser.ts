"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { db, type Profile } from "./db";

/**
 * 가짜 로그인 확인. 로그인 안 했으면 /login 으로 보낸다.
 * TODO(DB): 실제로는 서버 page.tsx 에서 `await requireKakaoUser("/경로")` (src/lib/auth/user.ts) 를 쓴다.
 */
export function useMockUser(returnTo: string) {
  const router = useRouter();
  const [user, setUser] = useState<Profile | null>(null);
  useEffect(() => {
    const d = db();
    const me = d.profiles.find((p) => p.id === d.session) ?? null;
    if (!me) router.replace(`/login?next=${encodeURIComponent(returnTo)}`);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소 값을 읽은 뒤 한 번 반영
    else setUser(me);
  }, [router, returnTo]);
  return user;
}
