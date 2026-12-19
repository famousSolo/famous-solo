import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronIcon } from "./icons";

export type MenuItem = {
  icon: string;
  label: string;
  meta?: string;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
};

/** 아이콘 타일 + › 가 있는 설정 화면 스타일 목록 */
export function MenuList({ items }: { items: MenuItem[] }) {
  return (
    <div className="text-ink my-4 divide-y divide-black/5 overflow-hidden rounded-[20px] bg-white shadow-[0_2px_4px_rgba(0,0,0,.05),0_12px_28px_rgba(0,0,0,.15)]">
      {items.map((it) => {
        const inner: ReactNode = (
          <>
            <span
              className={`grid size-9 shrink-0 place-items-center rounded-[11px] bg-[#eef3ef] text-[19px] ${it.disabled ? "opacity-45" : ""}`}
            >
              {it.icon}
            </span>
            <span
              className={`min-w-0 flex-1 ${it.danger ? "text-berry" : ""} ${it.disabled ? "opacity-45" : ""}`}
            >
              {it.label}
            </span>
            {it.meta && <small className="text-muted text-[13px]">{it.meta}</small>}
            <ChevronIcon className="size-[18px] shrink-0 text-black/25" />
          </>
        );
        const cls =
          "flex min-h-[60px] w-full items-center gap-3 px-4 text-left text-base font-medium active:bg-black/5 disabled:cursor-default";
        return it.href && !it.disabled ? (
          <Link key={it.label} href={it.href} className={cls}>
            {inner}
          </Link>
        ) : (
          <button
            key={it.label}
            type="button"
            className={cls}
            onClick={it.onClick}
            disabled={it.disabled}
          >
            {inner}
          </button>
        );
      })}
    </div>
  );
}
