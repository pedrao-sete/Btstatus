import { VerdictIcon } from "@/components/sky-icon";
import { badgeTone } from "@/components/weather-badge";
import { formatMm, type RenderedHour } from "@/lib/weather";

export function HourlyStrip({ hours }: { hours: RenderedHour[] }) {
  if (hours.length === 0) return null;

  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {hours.map((hour) => (
        <div
          key={hour.hourLabel}
          className={`flex w-14 shrink-0 flex-col items-center gap-1 rounded-lg px-1 py-2 text-center ${badgeTone(hour.level)} ${hour.past ? "opacity-60" : ""} ${hour.inBestWindow ? "ring-2 ring-sol-400" : ""}`}
        >
          <span className="text-caption">{hour.hourLabel}</span>
          <VerdictIcon level={hour.level} size={18} />
          <span className="text-small font-semibold">{hour.temperatureC}°</span>
          <span className="text-micro">{formatMm(hour.rainMmPerHour)}</span>
        </div>
      ))}
    </div>
  );
}
