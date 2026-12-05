import type { Metadata } from "next";
import { Suspense } from "react";
import { IntentWhenScreen } from "@/components/intent-flow";

export const metadata: Metadata = { title: "Vou jogar" };

export default function Page() {
  return (
    <Suspense>
      <IntentWhenScreen />
    </Suspense>
  );
}
