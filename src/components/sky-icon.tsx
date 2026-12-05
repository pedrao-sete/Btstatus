import { CloudRain, CloudSun, Sun, Wind } from "lucide-react";
import type { VerdictLevel } from "@/lib/verdict-rules";

export function VerdictIcon({ level, size }: { level: VerdictLevel; size: number }) {
  const props = { size, strokeWidth: 2.25, "aria-hidden": true as const };
  if (level === "otimo") return <Sun {...props} />;
  if (level === "bom") return <CloudSun {...props} />;
  if (level === "arriscado") return <Wind {...props} />;
  return <CloudRain {...props} />;
}
