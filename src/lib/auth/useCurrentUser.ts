"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { db, save, type Profile } from "@/lib/mock/db";

/**
 * 카카오 로그인한 사용자 (클라이언트 컴포넌트용). 확인 전에는 null.
 * 로그인 안 했거나 익명 사용자면 로그인 후 돌아오도록 /login 으로 보낸다.
 *
 * - 운영: 실제 Supabase 세션만 인정한다.
 * - 개발: 실제 세션이 없으면 "개발용 가짜 로그인" 세션도 인정한다 (카카오 키 없이 개발 가능).
 *
 * 화면 데이터는 아직 가짜 저장소(lib/mock)를 쓰므로, 실제 사용자를 가짜 저장소의 세션으로도 이어준다.
 * TODO(DB): 페이지의 data.ts 가 모두 Supabase 로 바뀌면 이 연결 부분(linkMockSession)을 지운다.
 */
export function useCurrentUser(returnTo: string) {
  const router = useRouter();
  const [user, setUser] = useState<Profile | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      const authUser = data.user;

      let me: Profile | null = null;
      if (authUser && !authUser.is_anonymous) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("nickname")
          .eq("id", authUser.id)
          .maybeSingle();
        me = linkMockSession(authUser.id, profile?.nickname ?? "솔로");
      } else if (process.env.NODE_ENV !== "production") {
        const d = db();
        me = d.profiles.find((p) => p.id === d.session) ?? null;
      }

      if (cancelled) return;
      if (me) setUser(me);
      else router.replace(`/login?next=${encodeURIComponent(returnTo)}`);
    })();

    return () => {
      cancelled = true;
    };
  }, [router, returnTo]);

  return user;
}

/** 실제 로그인 사용자를 가짜 저장소에도 같은 id 로 등록하고 세션으로 지정한다. */
function linkMockSession(id: string, nickname: string): Profile {
  const d = db();
  let me = d.profiles.find((p) => p.id === id);
  if (!me) {
    me = { id, nickname };
    d.profiles.push(me);
  } else {
    me.nickname = nickname;
  }
  d.session = id;
  save();
  return me;
}
