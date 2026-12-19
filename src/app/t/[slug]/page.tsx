import { Suspense } from "react";
import { WriteScreen } from "./_components/WriteScreen";

/** W-01·W-02 친구가 쓰는 롤링페이퍼 */
export default function WritePage() {
  return (
    <Suspense fallback={null}>
      <WriteScreen />
    </Suspense>
  );
}
