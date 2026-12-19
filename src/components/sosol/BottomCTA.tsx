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
    "flex min-h-[54px] w-full items-center justify-center gap-1.5 rounded-2xl bg-berry px-4 text-base font-bold text-white active:scale-[.98] disabled:opacity-45",
  gold: "flex min-h-[54px] w-full items-center justify-center gap-1.5 rounded-2xl bg-gold px-4 text-base font-bold text-forest active:scale-[.98] disabled:opacity-45",
  ghost:
    "flex min-h-[54px] w-full items-center justify-center gap-1.5 rounded-2xl bg-white/10 px-4 text-base font-bold text-snow active:bg-white/15 disabled:opacity-45",
  kakao:
    "flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-[#FEE500] px-4 text-base font-bold text-black/85 active:scale-[.98]",
  link: "mx-auto block p-3 text-sm text-snow/70 underline underline-offset-4",
} as const;

/** 흰 카드 */
export const card = "my-3 rounded-[18px] bg-white px-5 py-4.5 text-forest shadow-lg";
