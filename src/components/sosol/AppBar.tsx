"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { BackIcon } from "./icons";

/** 상단 앱바. back: 경로 문자열이면 그 경로로, true 면 뒤로 가기 */
export function AppBar({
  title,
  back,
  brand,
  right,
}: {
  title?: string;
  back?: string | true;
  brand?: boolean;
  right?: ReactNode;
}) {
  const router = useRouter();
  const backBtnClass = "grid size-11 shrink-0 place-items-center rounded-xl active:bg-white/10";
  return (
    <header className="bg-forest/90 sticky top-0 z-40 flex h-[calc(54px+env(safe-area-inset-top))] items-center gap-1 border-b border-white/5 px-2 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      {back === true && (
        <button
          type="button"
          aria-label="뒤로"
          className={backBtnClass}
          onClick={() => router.back()}
        >
          <BackIcon className="size-6" />
        </button>
      )}
      {typeof back === "string" && (
        <Link href={back} aria-label="뒤로" className={backBtnClass}>
          <BackIcon className="size-6" />
        </Link>
      )}
      {brand ? (
        <div className="flex-1 pl-2.5 text-[17px] font-extrabold tracking-tight">
          <span className="text-gold">나무</span>랄데 없는 사람
        </div>
      ) : (
        <div
          className={`flex-1 truncate px-1.5 text-[17px] font-bold ${back ? "text-center" : ""}`}
        >
          {title}
        </div>
      )}
      {right ?? (back ? <span className="w-11 shrink-0" /> : null)}
    </header>
  );
}
