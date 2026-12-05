"use client";

import { CloudSun, MapPin } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Clima", icon: CloudSun },
  { href: "/points", label: "Points", icon: MapPin },
] as const;

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Principal"
      className="z-20 flex h-20 shrink-0 border-t border-areia-200 bg-branco pb-[env(safe-area-inset-bottom)] shadow-float"
    >
      {TABS.map((tab) => {
        const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className="flex min-h-12 flex-1 flex-col items-center justify-center gap-1"
          >
            <span
              className={
                active
                  ? "flex h-8 w-12 items-center justify-center rounded-full bg-sol-400 text-tinta-900"
                  : "flex h-8 w-12 items-center justify-center text-tinta-400"
              }
            >
              <Icon size={24} strokeWidth={2.25} aria-hidden="true" />
            </span>
            <span className={active ? "text-caption text-mar-700" : "text-caption text-tinta-400"}>
              {tab.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
