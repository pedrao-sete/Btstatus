import { Suspense } from "react";
import { PlacarRegistrarScreen } from "@/components/placar-flow";

export default function PlacarPage() {
  return (
    <Suspense>
      <PlacarRegistrarScreen />
    </Suspense>
  );
}
