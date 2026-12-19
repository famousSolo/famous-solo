"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AppBar } from "@/components/sosol/AppBar";
import { BottomCTA, btn, pill } from "@/components/sosol/BottomCTA";
import { toast, Toaster } from "@/components/sosol/Toast";
import { ANSWER_MAX_LENGTH, QUESTIONS, type QuestionKey } from "@/lib/questions";
import {
  deleteOrnament,
  ensureAnonUser,
  getMyOrnament,
  getTree,
  saveOrnament,
  switchToAnonForDev,
  type Ornament,
  type OrnamentForm,
  type TreeInfo,
} from "../data";

const EMPTY: OrnamentForm = {
  authorNickname: "",
  questionKey: "unexpected",
  answer: "",
  cupidStamp: false,
  isSecret: false,
};

export function WriteScreen() {
  const { slug } = useParams<{ slug: string }>();
  const [tree, setTree] = useState<TreeInfo | null | undefined>(undefined);
  const [mine, setMine] = useState<Ornament | null>(null);
  const [form, setForm] = useState<OrnamentForm>(EMPTY);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const t = await getTree(slug);
      setTree(t);
      if (!t || t.isMine) return;
      await ensureAnonUser();
      const o = await getMyOrnament(t.treeId);
      setMine(o);
      if (o)
        setForm({
          authorNickname: o.author_nickname,
          questionKey: o.question_key as QuestionKey,
          answer: o.answer,
          cupidStamp: o.cupid_stamp,
          isSecret: o.is_secret,
        });
    })();
  }, [slug]);

  const set = <K extends keyof OrnamentForm>(k: K, v: OrnamentForm[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    if (!tree) return;
    setBusy(true);
    try {
      await saveOrnament(tree.treeId, form, mine?.id);
      setMine(await getMyOrnament(tree.treeId));
      setDone(true);
      scrollTo(0, 0);
    } catch (e) {
      toast(e instanceof Error ? e.message : "문제가 생겼어요", 4000);
      // 저장은 됐는데 검수에서 거절된 경우 다음 저장이 새 글이 아니라 수정이 되도록
      setMine(await getMyOrnament(tree.treeId).catch(() => mine));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!mine || !tree) return;
    try {
      await deleteOrnament(mine.id);
    } catch (e) {
      toast(e instanceof Error ? e.message : "문제가 생겼어요");
      return;
    }
    setMine(null);
    setForm(EMPTY);
    toast("글을 지웠어요");
  }

  if (tree === undefined) return <AppBar title="롤링페이퍼 쓰기" />;
  if (tree === null)
    return (
      <Message title="트리를 찾을 수 없어요 😢" sub="링크를 다시 확인해 주세요">
        <Link href="/" className={btn.gold}>
          나무랄데 없는 사람 둘러보기
        </Link>
      </Message>
    );
  if (tree.isMine)
    return (
      <Message title="내 트리예요" sub="친구들에게 이 링크를 보내주세요!">
        <Link href="/tree" className={btn.primary}>
          내 트리 보기
        </Link>
        {process.env.NODE_ENV !== "production" && (
          <button
            type="button"
            className={btn.link}
            onClick={async () => {
              await switchToAnonForDev();
              window.location.reload();
            }}
          >
            개발용: 친구 입장으로 써보기
          </button>
        )}
      </Message>
    );
  if (!tree.canWrite)
    return (
      <Message title="작성 기간이 끝났어요" sub="선물 상자가 이미 열렸어요.">
        <Link href="/tree" className={btn.gold}>
          🎄 나도 트리 만들기
        </Link>
      </Message>
    );

  if (done)
    return (
      <>
        <AppBar title="롤링페이퍼 쓰기" />
        <main className="px-5 pt-10 text-center">
          <div className="text-7xl">🎁</div>
          <h1 className="mt-3 text-[28px] leading-[1.28] font-extrabold tracking-[-0.045em]">
            오너먼트를 걸었어요!
          </h1>
          <p className="text-snow/70 mt-2">
            {tree.ownerNickname}은(는) 12월 24일 0시에
            <br />이 글을 처음 읽어요.
          </p>
          <button type="button" className={btn.link} onClick={() => setDone(false)}>
            내 글 다시 보기 · 고치기
          </button>
        </main>
        <BottomCTA>
          <Link href="/tree" className={btn.gold}>
            🎄 나도 트리 만들기
          </Link>
        </BottomCTA>
      </>
    );

  return (
    <>
      <AppBar title="롤링페이퍼 쓰기" />
      <main className="px-5 pt-2">
        <div className="mt-1.5 mb-4.5">
          <span className={pill}>✦ 친구에게 전하는 한 마디</span>
          <h1 className="mt-2.5 mb-1 text-[28px] leading-[1.28] font-extrabold tracking-[-0.045em]">
            작은 선물을 남겨주세요
          </h1>
          <p className="text-snow/75 text-[15px]">내가 아는 이 친구의 멋진 모습을 들려주세요.</p>
        </div>
        <div className="border-gold/20 bg-gold/10 flex items-center gap-3 rounded-[18px] border px-4 py-3.5">
          <span className="bg-gold/15 grid size-11 shrink-0 place-items-center rounded-[14px] text-[22px]">
            🎄
          </span>
          <div>
            <b className="block">{tree.ownerNickname}의 트리</b>
            <span className="text-snow/75 text-[13px]">
              이브 0시에 처음 읽게 될 한 마디를 남겨주세요
            </span>
          </div>
        </div>

        <Label htmlFor="nick">내 닉네임</Label>
        <input
          id="nick"
          className={input}
          maxLength={20}
          placeholder="친구가 알아볼 수 있는 이름"
          value={form.authorNickname}
          onChange={(e) => set("authorNickname", e.target.value)}
        />

        <Label htmlFor="q">질문</Label>
        <select
          id="q"
          className={input}
          value={form.questionKey}
          onChange={(e) => set("questionKey", e.target.value as QuestionKey)}
        >
          {QUESTIONS.map((q) => (
            <option key={q.key} value={q.key}>
              {q.text}
            </option>
          ))}
        </select>

        <Label htmlFor="a">답</Label>
        <textarea
          id="a"
          className={`${input} min-h-36`}
          maxLength={ANSWER_MAX_LENGTH}
          placeholder="구체적인 에피소드일수록 좋아요"
          value={form.answer}
          onChange={(e) => set("answer", e.target.value)}
        />
        <div className="text-snow/60 mt-1.5 text-right text-xs tabular-nums">
          {form.answer.length} / {ANSWER_MAX_LENGTH}
        </div>

        <div className="bg-forest-light my-3 divide-y divide-white/10 rounded-[18px] px-4">
          <Check
            id="cupid"
            checked={form.cupidStamp}
            onChange={(v) => set("cupidStamp", v)}
            title="💘 연애 상대로 추천해요"
            sub="큐피드 도장이 찍혀요"
          />
          <Check
            id="secret"
            checked={form.isSecret}
            onChange={(v) => set("isSecret", v)}
            title="🔒 비밀 오너먼트"
            sub="나중에 이 친구와 매칭된 사람만 볼 수 있어요"
          />
        </div>
        <p className="text-snow/50 text-[13px]">
          이브 0시 전까지 나만 보고 고칠 수 있어요. 연락처·학교·회사명은 자동으로 가려져요.
        </p>
        {mine && (
          <button type="button" className={btn.link} onClick={remove}>
            내 글 지우기
          </button>
        )}
      </main>
      <BottomCTA>
        <button type="button" className={btn.primary} disabled={busy} onClick={submit}>
          {mine ? "수정하기" : "오너먼트 걸기"}
        </button>
      </BottomCTA>
      <Toaster />
    </>
  );
}

const input =
  "w-full rounded-2xl border-[1.5px] border-black/10 bg-white px-4 py-3 text-base text-ink focus:border-[#7fb38a] focus:outline-none";

function Label({ htmlFor, children }: { htmlFor: string; children: string }) {
  return (
    <label htmlFor={htmlFor} className="text-snow/70 mt-4.5 mb-2 block text-sm font-semibold">
      {children}
    </label>
  );
}

function Check({
  id,
  checked,
  onChange,
  title,
  sub,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  title: string;
  sub: string;
}) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 py-3 text-[15px]">
      <input
        id={id}
        type="checkbox"
        className="accent-berry mt-0.5 size-5.5 shrink-0"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        {title}
        <span className="text-snow/50 block text-[13px]">{sub}</span>
      </span>
    </label>
  );
}

function Message({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <>
      <AppBar title="롤링페이퍼 쓰기" />
      <main className="px-5 pt-16 text-center">
        <h1 className="text-[28px] leading-[1.28] font-extrabold tracking-[-0.045em]">{title}</h1>
        <p className="text-snow/70 mt-2 mb-6">{sub}</p>
        {children}
      </main>
    </>
  );
}
