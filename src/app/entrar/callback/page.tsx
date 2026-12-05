import type { Metadata } from "next";
import { Suspense } from "react";
import { CallbackScreen } from "@/components/login-flow";

export const metadata: Metadata = { title: "Entrar" };

export default function CallbackPage() {
  return (
    <Suspense>
      <CallbackScreen />
    </Suspense>
  );
}
