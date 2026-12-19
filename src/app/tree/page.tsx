import { Suspense } from "react";
import { TreeScreen } from "./_components/TreeScreen";

/**
 * 내 트리. 상태에 따라 화면이 바뀐다 (화면설계도 상태표)
 * 봉인(T-01) → 개봉: 한 장씩 읽기(T-02) → 선택(T-03) → 소장(K-01) / 공개(G-01) → 숲 닫힘: 추억(M-01)
 * TODO(DB): 카카오 로그인 연동 후 여기서 `await requireKakaoUser("/tree")` 로 막는다.
 */
export default function TreePage() {
  return (
    <Suspense fallback={null}>
      <TreeScreen />
    </Suspense>
  );
}
