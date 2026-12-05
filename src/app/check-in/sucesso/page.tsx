import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckInSuccessScreen } from "@/components/checkin-flow";

export const metadata: Metadata = { title: "Check-in feito" };

export default function Page() {
  return (
    <Suspense>
      <CheckInSuccessScreen />
    </Suspense>
  );
}
