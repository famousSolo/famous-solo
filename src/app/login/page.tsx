import { Suspense } from "react";
import { AppBar } from "@/components/sosol/AppBar";
import { BottomCTA, btn, pill } from "@/components/sosol/BottomCTA";
import { DemoLoginButton } from "./_components/DemoLoginButton";

/** S-02 로그인. 카카오 링크(/auth/kakao?next=...)는 팀 규칙대로 유지한다. */
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <AppBar back />
      <main className="px-5 pt-11 text-center">
        <div
          aria-hidden
          className="bg-forest-light mx-auto mb-5.5 grid size-21 place-items-center rounded-[26px] text-[40px] shadow-[0_16px_38px_rgba(0,0,0,.24),inset_0_1px_rgba(255,255,255,.18)]"
        >
          🎄
        </div>
        <span className={pill}>첫 번째 선물 준비하기</span>
        <h1 className="mt-2 mb-2.5 text-[28px] leading-[1.28] font-extrabold tracking-[-0.045em]">
          반가워요!
          <br />
          카카오로 시작해요
        </h1>
        <p className="text-snow/75 mx-auto max-w-[320px] text-[15px]">
          닉네임 외에는 받지 않아요.
          <br />
          친구들이 내 트리에서 보게 될 이름이에요.
        </p>
      </main>
      <BottomCTA>
        <Suspense fallback={<KakaoLoginLink next="/tree" />}>
          <LoginActions searchParams={searchParams} />
        </Suspense>
      </BottomCTA>
    </>
  );
}

async function LoginActions({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { error, next, demo } = await searchParams;
  const to = typeof next === "string" ? next : "/tree";
  // 체험 버튼: 배포에서는 /login?demo=1 로 들어왔을 때만
  const showDemo = process.env.NODE_ENV !== "production" || demo === "1";
  return (
    <>
      {error && (
        <p className="text-berry mb-2 text-center text-sm">
          로그인에 실패했어요. 다시 시도해 주세요.
        </p>
      )}
      <KakaoLoginLink next={to} />
      {showDemo && <DemoLoginButton />}
    </>
  );
}

function KakaoLoginLink({ next }: { next: string }) {
  return (
    // 라우트 핸들러로 이동해야 하므로 <Link> 대신 <a>를 쓴다.
    <a href={`/auth/kakao?next=${encodeURIComponent(next)}`} className={btn.kakao}>
      카카오로 시작하기
    </a>
  );
}
