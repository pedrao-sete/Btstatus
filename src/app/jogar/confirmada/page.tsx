import type { Metadata } from "next";
import { Suspense } from "react";
import { IntentDoneScreen } from "@/components/intent-flow";

export const metadata: Metadata = { title: "Ida marcada" };

export default function Page() {
  return (
    <Suspense>
      <IntentDoneScreen />
    </Suspense>
  );
}
