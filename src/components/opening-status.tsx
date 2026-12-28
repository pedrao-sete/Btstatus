"use client";

import { useClientNow } from "@/components/use-client-now";
import { openingStatus, weekSummary } from "@/lib/opening-hours";

export function OpeningStatus({ pointId }: { pointId: string }) {
  const now = useClientNow();
  const status = now ? openingStatus(pointId, now) : null;
  if (!status) return null;
  return (
    <p
      className={`mt-1 inline-flex max-w-full rounded-full border-2 px-2.5 py-1 text-[13px] leading-4 font-bold ${status.open ? "border-otimo-700 bg-otimo-100 text-otimo-700" : "border-nao-700 bg-nao-100 text-nao-700"}`}
    >
      {status.label}
    </p>
  );
}

export function OpeningWeek({ pointId }: { pointId: string }) {
  const summary = weekSummary(pointId);
  if (!summary) return null;
  return <p className="mt-1 text-small font-semibold text-tinta-900">{summary}</p>;
}
