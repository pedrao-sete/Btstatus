"use client";

import type { ReactNode } from "react";
import { TabBar } from "@/components/tab-bar";

export function AppShell({
  children,
  scroll = true,
}: {
  children: ReactNode;
  scroll?: boolean;
}) {
  return (
    <div className="mx-auto flex h-dvh w-full max-w-[430px] flex-col bg-areia-50">
      <div className={scroll ? "min-h-0 flex-1 overflow-y-auto" : "flex min-h-0 flex-1 flex-col"}>
        {children}
      </div>
      <TabBar />
    </div>
  );
}
