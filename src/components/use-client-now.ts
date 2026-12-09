"use client";

import { useEffect, useState } from "react";

/** Clock read after mount so prerender does not freeze `new Date()`. */
export function useClientNow(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setNow(new Date()), 0);
    return () => window.clearTimeout(timer);
  }, []);
  return now;
}
