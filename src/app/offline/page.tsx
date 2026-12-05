import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";

export const metadata: Metadata = {
  title: "Sem conexão",
};

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-4 px-4 py-8">
      <Logo />
      <h1 className="text-h1">Sem conexão</h1>
      <p className="text-body text-tinta-700">
        O app abre offline, mas o clima não. Quando a rede voltar, os vereditos vêm do Open-Meteo de novo.
      </p>
      <Link
        href="/"
        className="flex h-12 items-center justify-center rounded-[14px] bg-mar-700 text-cta text-white"
      >
        Ir pro clima
      </Link>
    </main>
  );
}
