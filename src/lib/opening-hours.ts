/** Weekly hours collected from Google Maps. Minutes are local to America/Sao_Paulo. */

type Clock = `${number}:${number}`;
type Range = { open: number; close: number };
type DayHours = Range[] | "closed" | "all-day";

export type OpeningStatus = {
  open: boolean;
  label: string;
};

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;
const DAY_NAME = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"] as const;
const DAY_LABEL = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;

const HOURS: Record<string, DayHours[]> = {
  "arena-santista": week(span("08:00", "22:00"), span("09:00", "18:00")),
  "familia-beach-tennis": week(span("10:00", "22:00"), span("10:00", "19:00")),
  "ct-sandeid-beach-tennis": every("all-day"),
  "arena-personalytte-beach-tennis": every(span("07:00", "22:00")),
  "the-best-beach-tennis-pg": [
    "closed",
    span("07:00", "21:00"),
    span("06:00", "21:00"),
    span("07:00", "21:00"),
    span("06:00", "21:00"),
    span("07:00", "21:00"),
    span("07:00", "12:00"),
  ],
  "arena-guaruja-beach-tennis": [
    span("10:00", "20:00"),
    span("10:00", "22:00"),
    span("10:00", "22:00"),
    span("10:00", "22:00"),
    span("10:00", "22:00"),
    span("10:00", "22:00"),
    span("10:00", "23:00"),
  ],
  "tombeach-guaruja-beach-tennis": [
    span("11:00", "18:00"),
    span("15:00", "22:00"),
    span("15:00", "22:00"),
    span("15:00", "22:00"),
    span("15:00", "22:00"),
    "closed",
    span("11:00", "22:00"),
  ],
  "beach-tennis-bertioga-centro": every("all-day"),
  "beach-tennis-bertioga-guilherme-soster": every(span("07:00", "16:00")),
  "riviera-tenis-beach-tennis": [
    span("07:00", "14:00"),
    span("07:00", "21:00"),
    span("07:00", "21:00"),
    span("07:00", "21:00"),
    span("07:00", "21:00"),
    span("07:00", "21:00"),
    span("07:00", "21:00"),
  ],
  "arena-wsnet-beach-tennis-itanhaem": week(span("08:00", "22:00"), span("08:00", "18:00")),
};

function span(open: Clock, close: Clock): DayHours {
  return [{ open: minutes(open), close: minutes(close) }];
}

function every(day: DayHours): DayHours[] {
  return [day, day, day, day, day, day, day];
}

/** Index 0 is Sunday. Weekend hours apply to Saturday and Sunday. */
function week(weekday: DayHours, weekend: DayHours): DayHours[] {
  return [weekend, weekday, weekday, weekday, weekday, weekday, weekend];
}

function minutes(clock: Clock): number {
  const [hour, minute] = clock.split(":").map(Number);
  return hour * 60 + minute;
}

function rangesOf(day: DayHours): Range[] {
  if (day === "closed") return [];
  if (day === "all-day") return [{ open: 0, close: 24 * 60 }];
  return day;
}

function clockLabel(total: number): string {
  const hour = Math.floor(total / 60);
  const minute = total % 60;
  return minute === 0 ? `${hour}h` : `${hour}h${String(minute).padStart(2, "0")}`;
}

export function saoPauloClock(date: Date): { weekday: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(value.weekday ?? "");
  return { weekday, minutes: Number(value.hour) * 60 + Number(value.minute) };
}

export function openingStatus(pointId: string, now: Date): OpeningStatus | null {
  const days = HOURS[pointId];
  if (!days) return null;
  const clock = saoPauloClock(now);
  const today = days[clock.weekday];
  if (today === "all-day") return { open: true, label: "Aberta 24h" };

  const current = rangesOf(today).find((range) => clock.minutes >= range.open && clock.minutes < range.close);
  if (current) return { open: true, label: `Aberta · fecha às ${clockLabel(current.close)}` };

  const later = rangesOf(today).find((range) => range.open > clock.minutes);
  if (later) return { open: false, label: `Fechada · abre às ${clockLabel(later.open)}` };

  for (let ahead = 1; ahead <= 7; ahead += 1) {
    const weekday = (clock.weekday + ahead) % 7;
    const opening = rangesOf(days[weekday])[0];
    if (!opening) continue;
    const when = ahead === 1 ? "amanhã" : DAY_NAME[weekday];
    return { open: false, label: `Fechada · abre ${when} às ${clockLabel(opening.open)}` };
  }

  return { open: false, label: "Fechada" };
}

export function weekSummary(pointId: string): string | null {
  const days = HOURS[pointId];
  if (!days) return null;
  const runs: { start: number; end: number; text: string }[] = [];
  for (let pos = 0; pos < WEEK_ORDER.length; pos += 1) {
    const text = hoursText(days[WEEK_ORDER[pos]]);
    const last = runs[runs.length - 1];
    if (last && last.text === text && last.end === pos - 1) last.end = pos;
    else runs.push({ start: pos, end: pos, text });
  }
  const groups: { labels: string[]; text: string }[] = [];
  for (const run of runs) {
    const start = DAY_LABEL[WEEK_ORDER[run.start]];
    const end = DAY_LABEL[WEEK_ORDER[run.end]];
    const label = run.start === run.end ? start : `${start}–${end}`;
    const same = groups.find((group) => group.text === run.text);
    if (same) same.labels.push(label);
    else groups.push({ labels: [label], text: run.text });
  }
  return groups.map((group) => `${group.labels.join("/")} ${group.text}`).join(" · ");
}

function hoursText(day: DayHours): string {
  if (day === "closed") return "fechado";
  if (day === "all-day") return "24h";
  return rangesOf(day).map((range) => `${clockLabel(range.open)}–${clockLabel(range.close)}`).join(", ");
}
