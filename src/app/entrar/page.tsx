import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginScreen } from "@/components/login-flow";

export const metadata: Metadata = { title: "Entrar" };

export default function EntrarPage() {
  return (
    <Suspense>
      <LoginScreen />
    </Suspense>
  );
}
