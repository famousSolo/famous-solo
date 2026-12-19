"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AppBar } from "@/components/sosol/AppBar";
import { BottomCTA, btn, card, pill } from "@/components/sosol/BottomCTA";
import { toast, Toaster } from "@/components/sosol/Toast";
import { MIN_ORNAMENTS_TO_PLANT } from "@/lib/questions";
import type { AgeBand, Gender, SeekingGender } from "@/lib/mock/db";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import {
  AGE_BANDS,
  getPlantData,
  mockVerify,
  plantTree,
  REGIONS,
  SEEKING,
  type PlantData,
} from "../data";

export function PlantScreen() {
  const router = useRouter();
  const user = useCurrentUser("/plant");
  const [data, setData] = useState<PlantData | null>(null);
  const [adult, setAdult] = useState(false);
  const [gender, setGender] = useState<Gender>("male");
  const [ageBand, setAgeBand] = useState<AgeBand>("25-29");
  const [region, setRegion] = useState("서울");
  const [seeking, setSeeking] = useState<SeekingGender>("any");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    getPlantData().then((d) => {
      setData(d);
      if (d.current) {
        setAgeBand(d.current.ageBand);
        setRegion(d.current.region);
        setSeeking(d.current.seeking);
        setPicked(d.current.picked);
      }
    });
  }, [user]);

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  async function submit() {
    setBusy(true);
    try {
      if (!data?.verified) {
        if (!adult) throw new Error("만 19세 이상 본인인증이 필요해요");
        await mockVerify(gender);
      }
      await plantTree({ ageBand, region, seeking, picked });
      router.push("/tree");
    } catch (e) {
      toast(e instanceof Error ? e.message : "문제가 생겼어요");
    } finally {
      setBusy(false);
    }
  }

  let notice: ReactNode = null;
  if (data && (data.phase === "before" || data.phase === "writing" || data.phase === "waiting"))
    notice = <>트리 심기는 이브 자정에 선물 상자가 열린 뒤에 할 수 있어요.</>;
  else if (data?.phase === "closed")
    notice = (
      <>
        올해 숲은 닫혔어요.{" "}
        <Link href="/chat" className="text-berry font-bold">
          대화방 가기
        </Link>
      </>
    );
  else if (data && data.ornaments.length < MIN_ORNAMENTS_TO_PLANT)
    notice = (
      <>
        롤링페이퍼가 {MIN_ORNAMENTS_TO_PLANT}개 이상 있어야 트리를 심을 수 있어요. (지금{" "}
        {data.ornaments.length}개)
        <br />
        소장만 해도 충분히 멋진 트리예요 🎄
      </>
    );

  const select =
    "w-full rounded-2xl border-[1.5px] border-black/10 bg-white px-4 py-3 text-base text-ink";
  return (
    <>
      <AppBar title="트리 심기" back="/tree" />
      <main className="px-5 pt-2">
        <div className="border-b border-white/10 pt-2 pb-3.5">
          <span className={pill}>✦ 크리스마스 숲</span>
          <h1 className="mt-2.5 mb-1 text-[28px] leading-[1.28] font-extrabold tracking-[-0.045em]">
            숲에 트리 심기
          </h1>
          <p className="text-snow/75 text-[15px]">
            친구들의 글을 골라 내 트리를 소개해요.
            <br />
            숲은 12월 24일~25일 이틀만 열려요.
          </p>
        </div>
        {notice && <div className={card}>{notice}</div>}
        {data && !notice && (
          <>
            {!data.verified && (
              <Section title="본인인증" sub="만 19세 이상">
                <div className="bg-forest-light/60 rounded-[18px] px-4 py-1">
                  <label
                    htmlFor="adult"
                    className="flex cursor-pointer items-start gap-3 py-3 text-[15px]"
                  >
                    <input
                      id="adult"
                      type="checkbox"
                      className="accent-berry mt-0.5 size-5.5"
                      checked={adult}
                      onChange={(e) => setAdult(e.target.checked)}
                    />
                    <span>
                      만 19세 이상입니다
                      <span className="text-snow/50 block text-[13px]">
                        개발용: 실제 본인인증 대신 체크 (TODO)
                      </span>
                    </span>
                  </label>
                  <div className="flex items-center gap-3 border-t border-white/10 py-3 text-[15px]">
                    <label htmlFor="gender">나의 성별</label>
                    <select
                      id="gender"
                      className={`${select} ml-auto w-32 py-2`}
                      value={gender}
                      onChange={(e) => setGender(e.target.value as Gender)}
                    >
                      <option value="male">남성</option>
                      <option value="female">여성</option>
                    </select>
                  </div>
                </div>
              </Section>
            )}
            <Section title="숲에 걸 글" sub="고른 글만 다른 사람에게 보여요">
              {data.ornaments.map((o) => (
                <label
                  key={o.id}
                  htmlFor={`o-${o.id}`}
                  className={`text-ink my-2 flex cursor-pointer items-start gap-3 rounded-2xl border-2 bg-white px-4 py-3.5 ${picked.includes(o.id) ? "border-[#7fb38a]" : "border-transparent"} ${o.isSecret ? "cursor-default opacity-55" : ""}`}
                >
                  <input
                    id={`o-${o.id}`}
                    type="checkbox"
                    className="mt-0.5 size-5.5 shrink-0 accent-[#7fb38a]"
                    disabled={o.isSecret}
                    checked={picked.includes(o.id)}
                    onChange={() => toggle(o.id)}
                  />
                  <div>
                    <p className="text-muted text-[13px]">
                      {o.isSecret ? "🔒 비밀 오너먼트 · 매칭된 사람에게만 열려요" : o.question}
                    </p>
                    <p>{o.answer}</p>
                  </div>
                </label>
              ))}
            </Section>
            <Section title="기본 정보" sub="숲 필터에 쓰여요">
              <div className="grid grid-cols-2 gap-2">
                <Field id="age" label="나이대">
                  <select
                    id="age"
                    className={select}
                    value={ageBand}
                    onChange={(e) => setAgeBand(e.target.value as AgeBand)}
                  >
                    {AGE_BANDS.map((a) => (
                      <option key={a.value} value={a.value}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="region" label="활동 지역">
                  <select
                    id="region"
                    className={select}
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                  >
                    {REGIONS.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </Field>
                <Field id="seeking" label="찾는 상대">
                  <select
                    id="seeking"
                    className={select}
                    value={seeking}
                    onChange={(e) => setSeeking(e.target.value as SeekingGender)}
                  >
                    {SEEKING.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </Section>
          </>
        )}
      </main>
      {data && !notice && (
        <BottomCTA>
          <button type="button" className={btn.gold} disabled={busy} onClick={submit}>
            {data.current ? "수정하고 돌아가기" : "트리 심기"}
          </button>
        </BottomCTA>
      )}
      <Toaster />
    </>
  );
}

function Section({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <section>
      <div className="mt-6.5 mb-2 flex items-baseline gap-2">
        <b className="text-[17px]">{title}</b>
        <span className="text-snow/45 text-[13px]">{sub}</span>
      </div>
      {children}
    </section>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="text-snow/70 mb-2 block text-sm font-semibold">
        {label}
      </label>
      {children}
    </div>
  );
}
