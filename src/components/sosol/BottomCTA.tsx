import type { ReactNode } from "react";

/** 엄지가 닿는 아래쪽에 고정되는 주요 버튼 영역. withTabBar 면 탭바 위에 놓인다. */
export function BottomCTA({
  children,
  withTabBar = false,
}: {
  children: ReactNode;
  withTabBar?: boolean;
}) {
  return (
    <>
      <div className="h-24" />
      <div
        className={`from-forest fixed left-1/2 z-45 w-full max-w-md -translate-x-1/2 bg-gradient-to-t from-70% to-transparent px-5 pt-3 ${
          withTabBar
            ? "bottom-[calc(62px+env(safe-area-inset-bottom))] pb-3"
            : "bottom-0 pb-[calc(12px+env(safe-area-inset-bottom))]"
        }`}
      >
        {children}
      </div>
    </>
  );
}

/** 버튼 스타일 모음 (Link·button 공통 className) */
export const btn = {
  primary:
    "flex min-h-[54px] w-full items-center justify-center gap-1.5 rounded-[15px] bg-gold px-4 text-base font-bold text-gold-ink shadow-[0_8px_20px_rgba(0,0,0,.12)] active:scale-[.98] active:bg-[#b9d88f] disabled:opacity-45",
  gold: "flex min-h-[54px] w-full items-center justify-center gap-1.5 rounded-[15px] bg-gold px-4 text-base font-bold text-gold-ink shadow-[0_8px_20px_rgba(0,0,0,.12)] active:scale-[.98] active:bg-[#b9d88f] disabled:opacity-45",
  ghost:
    "flex min-h-[54px] w-full items-center justify-center gap-1.5 rounded-[15px] border border-white/10 bg-white/10 px-4 text-base font-bold text-snow active:bg-white/15 disabled:opacity-45",
  kakao:
    "flex min-h-[54px] w-full items-center justify-center rounded-[15px] bg-[#FEE500] px-4 text-base font-bold text-[#191600] active:scale-[.98]",
  link: "mx-auto block p-3 text-sm text-snow/70 underline underline-offset-4",
} as const;

/** 흰 카드 */
export const card =
  "my-3 rounded-[20px] bg-white px-5 py-4.5 text-ink shadow-[0_2px_4px_rgba(0,0,0,.05),0_12px_28px_rgba(0,0,0,.15)]";

/** 배경 위 작은 상태 알약 (예: ✦ 나만의 크리스마스 트리) */
export const pill =
  "inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-[13px] font-semibold text-[#d6ecb6]";
