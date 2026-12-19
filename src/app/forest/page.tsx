import { Suspense } from "react";
import { ForestScreen } from "./_components/ForestScreen";

/**
 * F-01~F-04 숲 (탑다운 2D) + K-02 숲 입구(소장한 사람)
 * Phaser 가 필요하다: 이 페이지 브랜치에서 `npm install phaser@3.80.1`
 */
export default function ForestPage() {
  return (
    <Suspense fallback={null}>
      <ForestScreen />
    </Suspense>
  );
}
