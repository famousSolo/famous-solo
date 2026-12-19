import { Suspense } from "react";
import { TreeScreen } from "./_components/TreeScreen";

/**
 * 내 트리. 상태에 따라 화면이 바뀐다 (화면설계도 상태표)
 * 봉인(T-01) → 개봉: 한 장씩 읽기(T-02) → 선택(T-03) → 소장(K-01) / 공개(G-01) → 숲 닫힘: 추억(M-01)
 * 로그인 확인은 TreeScreen 의 useCurrentUser 가 한다 (안 했으면 /login 으로).
 */
export default function TreePage() {
  return (
    <Suspense fallback={null}>
      <TreeScreen />
    </Suspense>
  );
}
