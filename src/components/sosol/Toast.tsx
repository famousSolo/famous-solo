"use client";

import { useEffect, useState } from "react";

/** 어디서든 toast("메시지") 로 띄운다. 화면에 <Toaster /> 가 하나 있어야 한다. */
export function toast(message: string, ms = 2500) {
  window.dispatchEvent(new CustomEvent("sosol-toast", { detail: { message, ms } }));
}

export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const on = (e: Event) => {
      const { message, ms } = (e as CustomEvent<{ message: string; ms: number }>).detail;
      setMsg(message);
      clearTimeout(timer);
      timer = setTimeout(() => setMsg(null), ms);
    };
    window.addEventListener("sosol-toast", on);
    return () => {
      window.removeEventListener("sosol-toast", on);
      clearTimeout(timer);
    };
  }, []);
  if (!msg) return null;
  return (
    <div
      role="status"
      className="fixed bottom-[calc(78px+env(safe-area-inset-bottom))] left-1/2 z-[1000] max-w-[calc(min(100vw,28rem)-32px)] -translate-x-1/2 rounded-2xl bg-[#1e2421]/95 px-4.5 py-3 text-center text-[15px] font-medium shadow-xl"
    >
      {msg}
    </div>
  );
}
