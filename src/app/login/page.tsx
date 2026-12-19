import { Suspense } from "react";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
      <h1 className="text-2xl font-bold">로그인</h1>
      <p className="text-snow/70 text-center">
        카카오 로그인만으로 시작해요.
        <br />
        닉네임 외에는 받지 않아요.
      </p>
      <Suspense fallback={<KakaoLoginLink next="/" />}>
        <LoginActions searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginActions({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { error, next } = await searchParams;
  return (
    <>
      {error && <p className="text-berry text-sm">로그인에 실패했어요. 다시 시도해 주세요.</p>}
      <KakaoLoginLink next={typeof next === "string" ? next : "/"} />
    </>
  );
}

function KakaoLoginLink({ next }: { next: string }) {
  return (
    // 라우트 핸들러로 이동해야 하므로 <Link> 대신 <a>를 쓴다.
    <a
      href={`/auth/kakao?next=${encodeURIComponent(next)}`}
      className="w-full rounded-2xl bg-[#FEE500] px-6 py-4 text-center font-semibold text-black/85"
    >
      카카오로 시작하기
    </a>
  );
}
