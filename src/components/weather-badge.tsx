import { VerdictIcon } from "@/components/sky-icon";
import type { VerdictLevel } from "@/lib/verdict-rules";

export function badgeTone(level: VerdictLevel): string {
  if (level === "otimo") return "bg-ok-100 text-ok-700";
  if (level === "bom") return "bg-mar-100 text-mar-700";
  if (level === "arriscado") return "bg-vento-100 text-vento-800";
  return "bg-perigo-100 text-perigo-700";
}

export function cardTone(level: VerdictLevel): string {
  if (level === "otimo") return "bg-ok-700 text-white";
  if (level === "bom") return "bg-mar-700 text-white";
  if (level === "arriscado") return "bg-vento-800 text-white";
  return "bg-perigo-700 text-white";
}

export function WeatherBadge({ level, label }: { level: VerdictLevel; label: string }) {
  return (
    <span
      className={`inline-flex h-[34px] items-center gap-1 rounded-full px-2.5 text-small ${badgeTone(level)}`}
    >
      <VerdictIcon level={level} size={18} />
      {label}
    </span>
  );
}
