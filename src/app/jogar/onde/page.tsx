import type { Metadata } from "next";
import { Suspense } from "react";
import { IntentWhereScreen } from "@/components/intent-flow";

export const metadata: Metadata = { title: "Escolher o point" };

export default function Page() {
  return (
    <Suspense>
      <IntentWhereScreen />
    </Suspense>
  );
}
