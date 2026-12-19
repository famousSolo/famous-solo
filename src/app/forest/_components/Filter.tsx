"use client";

import type { AgeBand, Gender } from "@/lib/mock/db";
import { KEYWORDS } from "@/lib/mock/ai";

export type Filters = {
  age: AgeBand | "";
  region: string;
  gender: Gender | "";
  keywords: string[];
};

export const AGE_LABEL: Record<AgeBand, string> = {
  "20-24": "20~24세",
  "25-29": "25~29세",
  "30-34": "30~34세",
  "35-39": "35~39세",
  "40+": "40세 이상",
};
const REGIONS = [
  "서울",
  "경기",
  "인천",
  "부산",
  "대구",
  "대전",
  "광주",
  "울산",
  "세종",
  "강원",
  "충북",
  "충남",
  "전북",
  "전남",
  "경북",
  "경남",
  "제주",
];

/** 나이대·지역·성별·키워드 필터. 조건에 맞는 나무만 불이 켜진다 */
export function Filter({
  filters,
  onChange,
  onReset,
  onClose,
}: {
  filters: Filters;
  onChange: (f: Filters) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const select =
    "min-h-[42px] w-full rounded-xl border-[1.5px] border-black/10 bg-white px-2.5 text-[15px] text-ink";
  const toggleKw = (k: string) =>
    onChange({
      ...filters,
      keywords: filters.keywords.includes(k)
        ? filters.keywords.filter((x) => x !== k)
        : [...filters.keywords, k],
    });
  return (
    <div className="fixed top-[calc(56px+env(safe-area-inset-top))] left-1/2 z-[12] w-full max-w-md -translate-x-1/2 px-2.5">
      <div className="text-ink rounded-2xl bg-white p-3 shadow-xl">
        <div className="grid grid-cols-3 gap-1.5">
          <label className="sr-only" htmlFor="f-age">
            나이대
          </label>
          <select
            id="f-age"
            className={select}
            value={filters.age}
            onChange={(e) => onChange({ ...filters, age: e.target.value as AgeBand | "" })}
          >
            <option value="">나이대</option>
            {(Object.keys(AGE_LABEL) as AgeBand[]).map((a) => (
              <option key={a} value={a}>
                {AGE_LABEL[a]}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="f-region">
            지역
          </label>
          <select
            id="f-region"
            className={select}
            value={filters.region}
            onChange={(e) => onChange({ ...filters, region: e.target.value })}
          >
            <option value="">지역</option>
            {REGIONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="f-gender">
            성별
          </label>
          <select
            id="f-gender"
            className={select}
            value={filters.gender}
            onChange={(e) => onChange({ ...filters, gender: e.target.value as Gender | "" })}
          >
            <option value="">성별</option>
            <option value="female">여성</option>
            <option value="male">남성</option>
          </select>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {Object.keys(KEYWORDS).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => toggleKw(k)}
              className={`min-h-[34px] rounded-full px-3 text-[13px] font-semibold ${filters.keywords.includes(k) ? "bg-gold text-gold-ink" : "text-muted bg-[#eef3ef]"}`}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            className="min-h-10 flex-1 rounded-xl border border-black/15 text-sm font-bold text-black/60"
            onClick={onReset}
          >
            불 끄기
          </button>
          <button
            type="button"
            className="bg-gold text-gold-ink min-h-10 flex-1 rounded-xl text-sm font-bold"
            onClick={onClose}
          >
            적용
          </button>
        </div>
      </div>
    </div>
  );
}
