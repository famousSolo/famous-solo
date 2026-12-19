import { Suspense } from "react";
import { KakaoLoginButton } from "./kakao-login-button";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
      <h1 className="text-2xl font-bold">로그인</h1>
      <p className="text-snow/70 text-center">카카오 로그인만으로 시작해요.</p>
      <Suspense fallback={<KakaoLoginButton next="/" />}>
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
      <KakaoLoginButton next={typeof next === "string" ? next : "/"} />
    </>
  );
}
