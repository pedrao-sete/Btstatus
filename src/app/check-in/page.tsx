import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckInChooseScreen } from "@/components/checkin-flow";

export const metadata: Metadata = { title: "Fazer check-in" };

export default function Page() {
  return (
    <Suspense>
      <CheckInChooseScreen />
    </Suspense>
  );
}
