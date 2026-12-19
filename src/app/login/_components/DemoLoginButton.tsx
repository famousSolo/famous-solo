"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { btn } from "@/components/sosol/BottomCTA";
import { setDemoSession } from "@/lib/my-state";
import { startDemo } from "../actions";

/**
 * 체험 계정으로 둘러보기. 친구 글 4개가 도착한 트리로 바로 "이브 자정 이후"를 체험한다.
 * 배포 사이트에서는 /login?demo=1 로 들어왔을 때만 보인다 (로컬 개발에서는 항상).
 */
export function DemoLoginButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mt-2">
      <button
        type="button"
        disabled={busy}
        className={btn.ghost}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const r = await startDemo();
          if (!r.ok) {
            setError(r.message);
            setBusy(false);
            return;
          }
          setDemoSession(true);
          router.replace("/tree");
          router.refresh();
        }}
      >
        {busy ? "체험 계정 만드는 중…" : "🎁 체험 계정으로 둘러보기"}
      </button>
      <p className="text-snow/60 mt-1.5 text-center text-xs">
        이브 자정 이후를 바로 체험해요. 실제 사용자와는 섞이지 않아요.
      </p>
      {error && <p className="text-berry mt-1 text-center text-xs">{error}</p>}
    </div>
  );
}
