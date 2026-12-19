"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BackIcon } from "@/components/sosol/icons";
import { toast, Toaster } from "@/components/sosol/Toast";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import {
  block,
  getRoom,
  isScamWarning,
  markRead,
  onMessage,
  report,
  sendMessage,
  type Message,
  type Room,
} from "../../data";

const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });

/** 키보드가 올라와도 입력창이 가려지지 않게 visualViewport 높이에 맞춘 세로 레이아웃 */
export function ChatRoom() {
  const { matchId } = useParams<{ matchId: string }>();
  const router = useRouter();
  const user = useCurrentUser(`/chat/${matchId}`);
  const [room, setRoom] = useState<Room | null | undefined>(undefined);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [paperOpen, setPaperOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [vh, setVh] = useState<number | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    getRoom(matchId)
      .then((r) => {
        setRoom(r);
        setMessages(r?.messages ?? []);
        if (r) void markRead(matchId);
      })
      .catch(() => setRoom(null));
    const off = onMessage(matchId, async (m) => {
      // 내가 보낸 메시지는 로컬 알림과 실시간 이벤트로 두 번 올 수 있다
      setMessages((ms) => (ms.some((x) => x.id === m.id) ? ms : [...ms, m]));
      void markRead(matchId); // 대화방을 보고 있으니 받은 메시지는 읽은 것
      const r = await getRoom(matchId).catch(() => null); // 비밀 오너먼트 공개 갱신
      if (r) setRoom(r);
    });
    return () => void off();
  }, [user, matchId]);

  useEffect(() => {
    const fit = () => setVh(window.visualViewport?.height ?? window.innerHeight);
    fit();
    window.visualViewport?.addEventListener("resize", fit);
    window.addEventListener("resize", fit);
    return () => {
      window.visualViewport?.removeEventListener("resize", fit);
      window.removeEventListener("resize", fit);
    };
  }, []);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages, vh]);

  async function send(body = text) {
    try {
      await sendMessage(matchId, body);
      setText("");
      input.current?.focus();
    } catch (e) {
      toast(e instanceof Error ? e.message : "문제가 생겼어요");
    }
  }

  if (room === null)
    return (
      <main className="px-5 pt-20 text-center">
        <p>대화방이 없어요</p>
        <Link href="/chat" className="text-gold">
          대화 목록으로
        </Link>
      </main>
    );
  if (!room) return null;

  const s = room.secrets;
  const chips = [...(messages.length ? [] : room.icebreakers)];
  return (
    <div className="flex flex-col" style={{ height: vh ? `${vh}px` : "100dvh" }}>
      <header className="bg-forest/95 relative flex shrink-0 items-center gap-1.5 border-b border-white/10 px-2 pt-[calc(8px+env(safe-area-inset-top))] pb-2">
        <Link href="/chat" aria-label="뒤로" className="grid size-10 place-items-center">
          <BackIcon className="size-6" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="text-[17px] leading-tight font-bold">{room.partner.nickname}</div>
          <div className="text-snow/60 truncate text-xs">{room.partner.keywords.join(" · ")}</div>
        </div>
        <button
          type="button"
          aria-label="메뉴"
          className="size-11 text-xl"
          onClick={() => setMenu(!menu)}
        >
          ⋯
        </button>
        {menu && (
          <div className="text-ink absolute top-full right-2.5 z-20 overflow-hidden rounded-xl bg-white shadow-xl">
            <button
              type="button"
              className="block w-40 px-4 py-3.5 text-left"
              onClick={async () => {
                setMenu(false);
                try {
                  toast(await report(room.partner.id, matchId));
                } catch (e) {
                  toast(e instanceof Error ? e.message : "문제가 생겼어요");
                }
              }}
            >
              신고하기
            </button>
            <button
              type="button"
              className="text-berry block w-40 border-t border-black/5 px-4 py-3.5 text-left"
              onClick={async () => {
                setMenu(false);
                if (!confirm(`${room.partner.nickname}님을 차단할까요? 서로 대화할 수 없게 돼요.`))
                  return;
                try {
                  toast(await block(room.partner.id));
                  setTimeout(() => router.replace("/chat"), 800);
                } catch (e) {
                  toast(e instanceof Error ? e.message : "문제가 생겼어요");
                }
              }}
            >
              차단하기
            </button>
          </div>
        )}
      </header>

      <button
        type="button"
        className="bg-gold/10 w-full shrink-0 px-4 py-2.5 text-left text-sm text-[#d6ecb6]"
        onClick={() => setPaperOpen(!paperOpen)}
      >
        📜 친구들이 말하는 <b>{room.partner.nickname}</b> {paperOpen ? "▴" : "▾"}
      </button>
      {paperOpen && (
        <div className="max-h-[38dvh] shrink-0 overflow-y-auto bg-black/15 px-3.5 pb-2">
          {[
            ...room.ornaments,
            ...s.unlocked.map((o) => ({ ...o, question: `🔓 비밀 오너먼트 · ${o.question}` })),
          ].map((o, i) => (
            <div key={i} className="text-ink my-2 rounded-2xl bg-white px-3.5 py-3">
              <p className="text-muted text-[13px]">{o.question}</p>
              <p className="text-[15px]">{o.answer}</p>
            </div>
          ))}
          {s.locked > 0 && (
            <p className="text-snow/70 py-1.5 text-[13px]">
              🔒 비밀 오너먼트 {s.locked}개가 더 있어요. 대화 {s.nextAt}마디가 되면 하나 열려요
              (지금 {messages.length}마디)
            </p>
          )}
        </div>
      )}

      <div ref={list} className="flex-1 overflow-y-auto overscroll-contain px-3.5 py-3">
        {!messages.length && (
          <p className="my-2.5 text-center text-[13px] text-[#d6ecb6]">
            💫 {room.partner.nickname}님과 서로 별을 달았어요!
            <br />
            아래 추천 문장으로 시작해보세요
          </p>
        )}
        {messages.map((m, i) => {
          const mine = m.sender_id === room.me;
          const gap = i === 0 || messages[i - 1].sender_id !== m.sender_id;
          return (
            <div key={m.id}>
              <div
                className={`flex items-end gap-1.5 ${mine ? "flex-row-reverse" : ""} ${gap ? "mt-3" : "mt-1"}`}
              >
                <div
                  className={`max-w-[76%] rounded-[18px] px-3.5 py-2 text-base leading-normal break-words whitespace-pre-wrap ${mine ? "bg-gold text-gold-ink rounded-br-md" : "text-ink rounded-bl-md bg-white"}`}
                >
                  {m.body}
                </div>
                <span className="text-snow/40 shrink-0 pb-0.5 text-[11px]">
                  {hhmm(m.created_at)}
                </span>
              </div>
              {isScamWarning(m.body) && (
                <p className="my-1.5 rounded-xl bg-[#e5484d]/20 px-3 py-2 text-[13px] text-[#ffcfc7]">
                  ⚠️ 외부 메신저로 옮기자거나 돈 얘기를 꺼내면 로맨스 스캠일 수 있어요. 조심하세요!
                </p>
              )}
            </div>
          );
        })}
      </div>

      <footer className="bg-forest/95 shrink-0 border-t border-white/10 pb-[env(safe-area-inset-bottom)]">
        {chips.length > 0 && (
          <div className="flex gap-2 overflow-x-auto px-3 pt-2.5">
            {chips.map((c) => (
              <button
                key={c}
                type="button"
                className="max-w-64 shrink-0 truncate rounded-full border border-white/20 bg-white/10 px-3 py-2 text-sm"
                onClick={() => send(c)}
              >
                {c}
              </button>
            ))}
          </div>
        )}
        <form
          className="flex items-center gap-2 px-3 py-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <label htmlFor="msg" className="sr-only">
            메시지
          </label>
          <input
            id="msg"
            ref={input}
            className="text-ink min-h-11 flex-1 rounded-full border-[1.5px] border-black/10 bg-white px-4 text-base"
            placeholder="메시지 보내기"
            maxLength={1000}
            autoComplete="off"
            enterKeyHint="send"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {/* 버튼을 눌러도 입력창 포커스 유지 (키보드가 내려가지 않게) */}
          <button
            type="submit"
            aria-label="전송"
            className="bg-gold text-gold-ink grid size-11 shrink-0 place-items-center rounded-full text-xl font-extrabold"
            onPointerDown={(e) => e.preventDefault()}
          >
            ↑
          </button>
        </form>
      </footer>
      <Toaster />
    </div>
  );
}
