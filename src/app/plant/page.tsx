import { Suspense } from "react";
import { PlantScreen } from "./_components/PlantScreen";

/** P-01 숲에 트리 심기 */
export default function PlantPage() {
  return (
    <Suspense fallback={null}>
      <PlantScreen />
    </Suspense>
  );
}
