import { BAND_LABEL } from "./band";
import {
  VERDICT_RANK,
  verdictForSample,
  verdictRules,
  type PlaySample,
  type VerdictFactor,
  type VerdictLevel,
  type VerdictResult,
} from "./verdict-rules";

export type { VerdictLevel } from "./verdict-rules";
export { VERDICT_LABEL } from "./verdict-rules";

const PLAY_START_HOUR = 7;
const PLAY_END_HOUR = 20;

export type HourPoint = {
  time: string;
  date: string;
  hour: number;
  temperatureC: number;
  windKmh: number;
  rainMmPerHour: number;
  cloudCoverPercent: number;
};

export function parseStamp(stamp: string): { date: string; hour: number } {
  const [date, time = "00:00"] = stamp.split("T");
  return { date, hour: Number(time.slice(0, 2)) };
}

export function formatMm(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(1).replace(".", ",");
}

const FACTOR_LINE: Record<VerdictFactor, (sample: PlaySample) => string> = {
  wind: (sample) => `vento ${Math.round(sample.windKmh)} km/h`,
  rain: (sample) => `chuva ${formatMm(sample.rainMmPerHour)} mm/h`,
  temperature: (sample) => `temperatura ${Math.round(sample.temperatureC)}°`,
  cloud: (sample) => `nuvem ${Math.round(sample.cloudCoverPercent)}%`,
};

export function summarize(result: VerdictResult, sample: PlaySample): string {
  if (result.level === "otimo") return "Nesta hora o tempo está ótimo.";

  const limiting = result.limiting.map((factor) => FACTOR_LINE[factor](sample)).join(" e ");
  return `Nesta hora pesa ${limiting}.`;
}

type DayPeriod = "manha" | "tarde" | "noite";

function dayPeriod(hour: number): DayPeriod {
  if (hour < 12) return "manha";
  if (hour < 18) return "tarde";
  return "noite";
}

function rainHead(periods: DayPeriod[]): string {
  if (periods.length === 1 && periods[0] === "manha") return "Chuva de manhã.";
  if (periods.length === 1 && periods[0] === "tarde") return "Chuva à tarde.";
  if (periods.length === 1 && periods[0] === "noite") return "Chuva à noite.";
  if (periods.length >= 3) return "Chuva o dia todo.";
  if (periods[0] === "manha" && periods[1] === "tarde") return "Chuva de manhã à tarde.";
  if (periods[0] === "tarde" && periods[1] === "noite") return "Chuva à tarde e à noite.";
  return "Chuva o dia todo.";
}

/**
 * Rain copy from the day's hourly mm, e.g. "Chuva à tarde. Praia só até 12h."
 * The hour and the period come from those hours.
 * Returns null when the day has no rainy play hour.
 */
export function rainSummary(hours: HourPoint[], date: string): string | null {
  const rainyAbove = verdictRules.rainMmPerHour.bomMax;
  const play = hours
    .filter((hour) => hour.date === date && hour.hour >= PLAY_START_HOUR && hour.hour <= PLAY_END_HOUR)
    .sort((a, b) => a.hour - b.hour);
  const rainy = play.filter((hour) => hour.rainMmPerHour > rainyAbove);
  if (play.length === 0 || rainy.length === 0) return null;

  const periods = [...new Set(rainy.map((hour) => dayPeriod(hour.hour)))];
  const head = rainHead(periods);
  const firstRain = rainy[0];
  const dryBefore = play.some(
    (hour) => hour.hour < firstRain.hour && hour.rainMmPerHour <= rainyAbove,
  );
  if (!dryBefore) return head;
  return `${head} Praia só até ${firstRain.hour}h.`;
}

/** Covered courts stay playable in the rain, so the line never uses the beach cutoff. */
export function coveredRainSummary(hours: HourPoint[], date: string, coveredCourts: number): string | null {
  if (!rainSummary(hours, date)) return null;
  return `Chuva hoje, mas as ${coveredCourts} quadras cobertas rolam.`;
}

export type RenderedHour = {
  hourLabel: string;
  temperatureC: number;
  rainMmPerHour: number;
  cloudCoverPercent: number;
  level: VerdictLevel;
  inBestWindow: boolean;
  past: boolean;
};

export type RenderedVerdict = {
  level: VerdictLevel;
  label: string;
  summary: string;
  bestWindowLabel: string | null;
};

export type RenderedForecast = {
  id: string;
  temperatureC: number;
  windKmh: number;
  rainMmPerHour: number;
  cloudCoverPercent: number;
  verdict: RenderedVerdict;
  hourly: RenderedHour[];
};

function sampleOf(hour: HourPoint): PlaySample {
  return {
    windKmh: hour.windKmh,
    rainMmPerHour: hour.rainMmPerHour,
    temperatureC: hour.temperatureC,
    cloudCoverPercent: hour.cloudCoverPercent,
  };
}

function playableLevel(level: VerdictLevel): boolean {
  return VERDICT_RANK[level] <= VERDICT_RANK.bom;
}

function bestWindow(hours: Array<{ hour: number; level: VerdictLevel }>): {
  startHour: number;
  endHour: number;
} | null {
  let bestStart = -1;
  let bestLength = 0;
  let index = 0;

  while (index < hours.length) {
    if (!playableLevel(hours[index].level)) {
      index += 1;
      continue;
    }
    let end = index;
    while (end + 1 < hours.length && playableLevel(hours[end + 1].level) && hours[end + 1].hour === hours[end].hour + 1) {
      end += 1;
    }
    const length = end - index + 1;
    if (length >= 2 && length > bestLength) {
      bestLength = length;
      bestStart = index;
    }
    index = end + 1;
  }

  if (bestStart < 0) return null;
  return {
    startHour: hours[bestStart].hour,
    endHour: hours[bestStart + bestLength - 1].hour + 1,
  };
}

export function renderForecast(input: {
  id: string;
  covered: boolean;
  /** Covered courts at this point. Used only in the rain line. */
  coveredCourts?: number;
  /** Local timestamp, America/Sao_Paulo, from Open-Meteo. */
  now: string;
  hours: HourPoint[];
}): RenderedForecast {
  const now = parseStamp(input.now);
  const playHour = input.hours.find((hour) => hour.date === now.date && hour.hour === now.hour);
  if (!playHour) {
    throw new Error("A previsão não trouxe a hora do jogo.");
  }

  const sample = sampleOf(playHour);
  const result = verdictForSample(sample, { covered: input.covered });
  const laterToday = input.hours.filter(
    (hour) =>
      hour.date === now.date &&
      hour.hour >= now.hour &&
      hour.hour >= PLAY_START_HOUR &&
      hour.hour <= PLAY_END_HOUR,
  );
  const window = bestWindow(
    laterToday.map((hour) => ({
      hour: hour.hour,
      level: verdictForSample(sampleOf(hour), { covered: input.covered }).level,
    })),
  );
  const windowLabel = window ? `${window.startHour}h às ${window.endHour}h` : null;
  const rainLine =
    input.covered && input.coveredCourts != null
      ? coveredRainSummary(input.hours, now.date, input.coveredCourts)
      : input.covered
        ? null
        : rainSummary(input.hours, now.date);
  const factorLine = summarize(result, sample);
  const summary = rainLine ?? (windowLabel ? `${factorLine} Melhor janela: ${windowLabel}.` : factorLine);

  const hourly = input.hours
    .filter((hour) => hour.date === now.date && hour.hour >= 8 && hour.hour <= 20 && hour.hour % 2 === 0)
    .map((hour) => {
      const level = verdictForSample(sampleOf(hour), { covered: input.covered }).level;
      return {
        hourLabel: `${String(hour.hour).padStart(2, "0")}h`,
        temperatureC: Math.round(hour.temperatureC),
        rainMmPerHour: hour.rainMmPerHour,
        cloudCoverPercent: Math.round(hour.cloudCoverPercent),
        level,
        inBestWindow: window ? hour.hour >= window.startHour && hour.hour < window.endHour : false,
        past: hour.hour < now.hour,
      };
    });

  return {
    id: input.id,
    temperatureC: Math.round(playHour.temperatureC),
    windKmh: Math.round(playHour.windKmh),
    rainMmPerHour: playHour.rainMmPerHour,
    cloudCoverPercent: Math.round(playHour.cloudCoverPercent),
    verdict: {
      level: result.level,
      label: result.level === "arriscado" ? BAND_LABEL.arriscado : result.label,
      summary,
      bestWindowLabel: windowLabel,
    },
    hourly,
  };
}

/** City card: the worst point at this hour, so the headline matches a real court. */
export function renderCityForecast(forecasts: RenderedForecast[]): RenderedForecast {
  const worst = forecasts.reduce((current, item) =>
    VERDICT_RANK[item.verdict.level] > VERDICT_RANK[current.verdict.level] ? item : current,
  );
  const mixed = forecasts.some((item) => item.verdict.level !== worst.verdict.level);
  return {
    ...worst,
    id: "santos",
    verdict: {
      ...worst.verdict,
      summary: mixed
        ? `${worst.verdict.summary} Os points não estão iguais.`
        : worst.verdict.summary,
    },
  };
}

export type OpenMeteoCurrent = { time: string };

export type OpenMeteoHourly = {
  time: string[];
  temperature_2m: Array<number | null>;
  precipitation: Array<number | null>;
  cloud_cover: Array<number | null>;
  wind_speed_10m: Array<number | null>;
};

export function toHourPoints(hourly: OpenMeteoHourly): HourPoint[] {
  const points: HourPoint[] = [];
  let missing = 0;

  for (let index = 0; index < hourly.time.length; index += 1) {
    const temperatureC = hourly.temperature_2m[index];
    const rainMmPerHour = hourly.precipitation[index];
    const cloudCoverPercent = hourly.cloud_cover[index];
    const windKmh = hourly.wind_speed_10m[index];

    if (
      temperatureC === null ||
      rainMmPerHour === null ||
      cloudCoverPercent === null ||
      windKmh === null
    ) {
      missing += 1;
      continue;
    }

    const stamp = hourly.time[index];
    const { date, hour } = parseStamp(stamp);
    points.push({
      time: stamp,
      date,
      hour,
      temperatureC,
      windKmh,
      rainMmPerHour,
      cloudCoverPercent,
    });
  }

  if (points.length < 12 || missing > 6) {
    throw new Error("Open-Meteo devolveu a previsão horária incompleta.");
  }

  return points;
}

const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export function formatLongDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  const weekday = WEEKDAYS[utc.getUTCDay()];
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${day} de ${MONTHS[month - 1]}`;
}

export type ForecastPayload = {
  fetchedAt: string;
  dateLabel: string;
  day: RenderedForecast;
  points: RenderedForecast[];
  /** Present only when the request asks for 5 days. Home keeps the 2-day payload. */
  series?: { id: string; hours: HourPoint[] }[];
};
