import { Suspense } from "react";
import { AppBar } from "@/components/sosol/AppBar";
import { BottomCTA, btn } from "@/components/sosol/BottomCTA";
import { MockLoginButton } from "./_components/MockLoginButton";

/** S-02 로그인. 카카오 링크(/auth/kakao?next=...)는 팀 규칙대로 유지한다. */
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <AppBar back />
      <main className="px-5 pt-5">
        <h1 className="text-[26px] leading-snug font-extrabold tracking-tight">
          반가워요!
          <br />
          카카오로 시작해요
        </h1>
        <p className="text-snow/70 mt-2 text-[15px]">
          닉네임 외에는 받지 않아요. 친구들에게 이 닉네임으로 보여요.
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
  const { error, next } = await searchParams;
  const to = typeof next === "string" ? next : "/tree";
  return (
    <>
      {error && (
        <p className="text-berry mb-2 text-center text-sm">
          로그인에 실패했어요. 다시 시도해 주세요.
        </p>
      )}
      <KakaoLoginLink next={to} />
      {process.env.NODE_ENV !== "production" && <MockLoginButton next={to} />}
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
