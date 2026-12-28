import { Suspense } from "react";
import { DuplaQuimicaScreen } from "@/components/dupla-flow";

export default function DuplaQuimicaPage() {
  return (
    <Suspense>
      <DuplaQuimicaScreen />
    </Suspense>
  );
}
