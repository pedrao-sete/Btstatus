import Link from "next/link";
import { Logo } from "@/components/logo";

export default function PointNotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-4 px-4 py-8">
      <Logo />
      <h1 className="text-h1">Não achei esse point</h1>
      <p className="text-body text-tinta-700">A lista de Santos está nos points.</p>
      <Link
        href="/points"
        className="flex h-12 items-center justify-center rounded-[14px] bg-mar-700 text-cta text-white"
      >
        Ver points
      </Link>
    </main>
  );
}
