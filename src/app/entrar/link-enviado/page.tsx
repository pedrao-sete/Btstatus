import type { Metadata } from "next";
import { Suspense } from "react";
import { LinkSentScreen } from "@/components/login-flow";

export const metadata: Metadata = { title: "Confira seu e-mail" };

export default function LinkSentPage() {
  return (
    <Suspense>
      <LinkSentScreen />
    </Suspense>
  );
}
