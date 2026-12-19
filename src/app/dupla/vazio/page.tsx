import { Suspense } from "react";
import { DuplaQuimicaScreen } from "@/components/dupla-flow";

export default function DuplaVazioPage() {
  return (
    <Suspense>
      <DuplaQuimicaScreen />
    </Suspense>
  );
}
