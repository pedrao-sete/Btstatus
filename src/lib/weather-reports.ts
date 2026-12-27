export type WeatherCondition = "sol" | "chuva";

export type WeatherReport = {
  id: string;
  pointId: string;
  userId: string;
  condition: WeatherCondition;
  createdAt: string;
};

export type WeatherSummary = {
  condition: WeatherCondition;
  people: number;
  lastAt: string;
  minutesAgo: number;
};

export const REPORT_WINDOW_MS = 60 * 60 * 1000;
export const REPORT_COOLDOWN_MS = 15 * 60 * 1000;

export function isWeatherCondition(value: string): value is WeatherCondition {
  return value === "sol" || value === "chuva";
}

/** Majority of each person's latest report in the last 60 minutes. A tie keeps the newest report. */
export function summarizeReports(reports: WeatherReport[], pointId: string, now: Date): WeatherSummary | null {
  const cutoff = now.getTime() - REPORT_WINDOW_MS;
  const latestByUser = new Map<string, WeatherReport>();

  for (const report of reports) {
    if (report.pointId !== pointId) continue;
    const at = Date.parse(report.createdAt);
    if (!Number.isFinite(at) || at < cutoff || at > now.getTime() + 60_000) continue;
    const current = latestByUser.get(report.userId);
    if (!current || Date.parse(current.createdAt) < at) latestByUser.set(report.userId, report);
  }

  const fresh = [...latestByUser.values()];
  if (fresh.length === 0) return null;

  let sol = 0;
  let chuva = 0;
  let newest = fresh[0];
  for (const report of fresh) {
    if (report.condition === "sol") sol += 1;
    else chuva += 1;
    if (Date.parse(report.createdAt) > Date.parse(newest.createdAt)) newest = report;
  }

  const condition: WeatherCondition = sol === chuva ? newest.condition : sol > chuva ? "sol" : "chuva";
  const minutesAgo = Math.max(0, Math.floor((now.getTime() - Date.parse(newest.createdAt)) / 60_000));
  return { condition, people: fresh.length, lastAt: newest.createdAt, minutesAgo };
}

export function crowdHeadline(summary: WeatherSummary): string {
  const condition = summary.condition === "sol" ? "tá sol" : "tá chovendo";
  const people = summary.people === 1 ? "1 pessoa" : `${summary.people} pessoas`;
  return `Na areia agora: ${condition} · ${people} · ${ageLabel(summary.minutesAgo)}`;
}

export function crowdPill(summary: WeatherSummary): string {
  const condition = summary.condition === "sol" ? "tá sol" : "chovendo";
  return `Na areia: ${condition} · ${ageLabel(summary.minutesAgo)}`;
}

function ageLabel(minutesAgo: number): string {
  if (minutesAgo < 1) return "agora";
  return `há ${minutesAgo} min`;
}

const LOCAL_KEY = "bpp-weather-reports";

export function readLocalReports(): WeatherReport[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WeatherReport[];
    return Array.isArray(parsed) ? parsed.filter((item) => isWeatherCondition(item.condition)) : [];
  } catch {
    return [];
  }
}

export function writeLocalReport(report: WeatherReport): WeatherReport[] {
  const now = Date.now();
  const kept = readLocalReports().filter((item) => {
    const recentSame =
      item.userId === report.userId &&
      item.pointId === report.pointId &&
      now - Date.parse(item.createdAt) < REPORT_COOLDOWN_MS;
    return !recentSame;
  });
  const saved = [...kept, report];
  sessionStorage.setItem(LOCAL_KEY, JSON.stringify(saved));
  return saved;
}
