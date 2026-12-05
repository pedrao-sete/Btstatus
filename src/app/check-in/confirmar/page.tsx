import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckInConfirmScreen } from "@/components/checkin-flow";

export const metadata: Metadata = { title: "Confirmar check-in" };

export default function Page() {
  return (
    <Suspense>
      <CheckInConfirmScreen />
    </Suspense>
  );
}
