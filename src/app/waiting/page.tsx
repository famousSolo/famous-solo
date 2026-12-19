import { Suspense } from "react";
import { WaitingScreen } from "./_components/WaitingScreen";

/** U-01 이브 자정 대기실 (23:50~) */
export default function WaitingPage() {
  return (
    <Suspense fallback={null}>
      <WaitingScreen />
    </Suspense>
  );
}
