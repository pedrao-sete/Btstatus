import { CircleCheck, Cloud, CloudRain, CloudSun, OctagonX, Sun, ThumbsUp, TriangleAlert } from "lucide-react";
import { BAND_LABEL, BAND_METER, bandClass, type BandClass } from "@/lib/band";
import type { VerdictLevel } from "@/lib/verdict-rules";

const ICONS = {
  otimo: CircleCheck,
  bom: ThumbsUp,
  arriscado: TriangleAlert,
  nao: OctagonX,
} as const;

export function BandBadge({ level }: { level: VerdictLevel }) {
  const tone = bandClass(level);
  const Icon = ICONS[tone];
  return (
    <span className={`badge ${tone}`}>
      <Icon size={18} strokeWidth={2.5} aria-hidden="true" />
      {BAND_LABEL[level]}
    </span>
  );
}

export function BandMeter({ level, className = "" }: { level: VerdictLevel; className?: string }) {
  const tone = bandClass(level);
  const filled = BAND_METER[level];
  return (
    <span className={`meter ${tone} ${className}`} aria-label={`${filled} de 4`}>
      {[0, 1, 2, 3].map((index) => (
        <i key={index} className={index < filled ? "on" : undefined} />
      ))}
    </span>
  );
}

export function BandMark({ level, size = 18 }: { level: VerdictLevel; size?: number }) {
  const Icon = ICONS[bandClass(level)];
  return <Icon size={size} strokeWidth={2.5} aria-hidden="true" />;
}

export function ConditionIcon({
  rainMmPerHour,
  cloudCoverPercent,
  size = 18,
}: {
  rainMmPerHour: number;
  cloudCoverPercent: number;
  size?: number;
}) {
  const props = { size, strokeWidth: 2.25, "aria-hidden": true as const };
  if (rainMmPerHour >= 1) return <CloudRain {...props} />;
  if (rainMmPerHour > 0.2) return <CloudRain {...props} />;
  if (cloudCoverPercent > 70) return <Cloud {...props} />;
  if (cloudCoverPercent > 40) return <CloudSun {...props} />;
  return <Sun {...props} />;
}

export function bandTone(level: VerdictLevel): BandClass {
  return bandClass(level);
}
