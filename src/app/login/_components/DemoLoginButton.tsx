"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { btn } from "@/components/sosol/BottomCTA";
import { setDemoSession } from "@/lib/my-state";
import { createClient } from "@/lib/supabase/client";

/**
 * 체험 계정으로 둘러보기. 친구 글 4개가 도착한 트리로 바로 "이브 자정 이후"를 체험한다.
 * 익명 로그인 → DB 함수 start_demo() 가 그 계정을 체험 계정으로 만든다 (서버 키 불필요).
 * 배포 사이트에서는 /login?demo=1 로 들어왔을 때만 보인다 (로컬 개발에서는 항상).
 */
export function DemoLoginButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const supabase = createClient();
      await supabase.auth.signOut(); // 매번 새 체험 계정
      const anon = await supabase.auth.signInAnonymously();
      if (anon.error) throw anon.error;
      const r = await supabase.rpc("start_demo");
      if (r.error) throw r.error;
      setDemoSession(true);
      router.replace("/tree");
      router.refresh();
    } catch (e) {
      console.error("start_demo", e);
      setError("체험 계정을 만들지 못했어요. 잠시 후 다시 시도해 주세요");
      setBusy(false);
    }
  }

  return (
    <div className="mt-2">
      <button type="button" disabled={busy} className={btn.ghost} onClick={start}>
        {busy ? "체험 계정 만드는 중…" : "🎁 체험 계정으로 둘러보기"}
      </button>
      <p className="text-snow/60 mt-1.5 text-center text-xs">
        이브 자정 이후를 바로 체험해요. 실제 사용자와는 섞이지 않아요.
      </p>
      {error && <p className="text-berry mt-1 text-center text-xs">{error}</p>}
    </div>
  );
}
