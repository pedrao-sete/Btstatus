import { BandMeter, ConditionIcon } from "@/components/band-ui";
import { bandClass } from "@/lib/band";
import { formatMm, type RenderedHour } from "@/lib/weather";

export function HourlyStrip({ hours }: { hours: RenderedHour[] }) {
  if (hours.length === 0) return null;

  return (
    <div className="hours">
      {hours.map((hour) => (
        <div key={hour.hourLabel} className={`h ${bandClass(hour.level)} ${hour.past ? "opacity-60" : ""}`}>
          <span>{hour.hourLabel}</span>
          <ConditionIcon
            rainMmPerHour={hour.rainMmPerHour}
            cloudCoverPercent={hour.cloudCoverPercent}
            size={16}
          />
          <b>{hour.temperatureC}°</b>
          <BandMeter level={hour.level} />
          <span className="text-[13px] leading-4 font-medium">{formatMm(hour.rainMmPerHour)}</span>
        </div>
      ))}
    </div>
  );
}
