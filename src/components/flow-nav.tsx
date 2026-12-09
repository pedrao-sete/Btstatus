"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export function FlowNav({
  title,
  subtitle,
  backHref,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
}) {
  const router = useRouter();
  return (
    <div className="nav">
      <button
        type="button"
        className="nbk"
        aria-label="Voltar"
        onClick={() => (backHref ? router.push(backHref) : router.back())}
      >
        <ArrowLeft size={22} strokeWidth={2.25} />
      </button>
      <div>
        <p className="tt">{title}</p>
        {subtitle ? <p className="ss">{subtitle}</p> : null}
      </div>
    </div>
  );
}

export function FlowFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-areia-50 px-4 pt-3 pb-6">
      {children}
    </div>
  );
}
