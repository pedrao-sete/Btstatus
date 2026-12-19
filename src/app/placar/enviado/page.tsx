import { Suspense } from "react";
import { PlacarEnviadoScreen } from "@/components/placar-flow";

export default function PlacarEnviadoPage() {
  return (
    <Suspense>
      <PlacarEnviadoScreen />
    </Suspense>
  );
}
