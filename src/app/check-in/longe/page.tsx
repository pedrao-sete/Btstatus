import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckInFarScreen } from "@/components/checkin-flow";

export const metadata: Metadata = { title: "Longe do point" };

export default function Page() {
  return (
    <Suspense>
      <CheckInFarScreen />
    </Suspense>
  );
}
