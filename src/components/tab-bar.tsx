"use client";

import { MapPin, Newspaper, Trophy, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Feed", icon: Newspaper },
  { href: "/points", label: "Points", icon: MapPin },
  { href: "/ranking", label: "Ranking", icon: Trophy },
  { href: "/perfil", label: "Perfil", icon: UserRound },
] as const;

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Principal"
      className="z-20 flex h-20 shrink-0 border-t-2 border-tinta-900 bg-branco px-2 pt-2 pb-[max(16px,env(safe-area-inset-bottom))]"
    >
      {TABS.map((tab) => {
        const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[13px] leading-4 font-semibold ${active ? "text-tinta-900" : "text-tinta-600"}`}
          >
            <span
              className={`flex h-8 w-14 items-center justify-center rounded-full border-2 ${active ? "border-tinta-900 bg-sol-400" : "border-transparent"}`}
            >
              <Icon size={24} strokeWidth={2.25} aria-hidden="true" />
            </span>
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
