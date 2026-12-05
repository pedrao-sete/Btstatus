import { playConfig } from "./play-config";

export type CheckInRecord = {
  id: string;
  pointId: string;
  playerId: string;
  createdAt: string;
};

export type IntentRecord = {
  id: string;
  pointId: string;
  playerId: string;
  /** ISO timestamp of the chosen hour, America/Sao_Paulo wall time stored as UTC. */
  startsAt: string;
};

const TZ = "America/Sao_Paulo";

export function localDayKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function localHour(iso: string): number {
  const hour = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
  return Number(hour);
}

export function countCheckInsToday(
  checkIns: CheckInRecord[],
  pointId: string,
  nowIso: string,
): number {
  const day = localDayKey(nowIso);
  const ids = new Set(
    checkIns
      .filter((row) => row.pointId === pointId && localDayKey(row.createdAt) === day)
      .map((row) => row.playerId),
  );
  return ids.size;
}

export function alreadyCheckedInToday(
  checkIns: CheckInRecord[],
  pointId: string,
  playerId: string,
  nowIso: string,
): boolean {
  if (!playConfig.oneCheckInPerPointPerDay) return false;
  const day = localDayKey(nowIso);
  return checkIns.some(
    (row) =>
      row.pointId === pointId &&
      row.playerId === playerId &&
      localDayKey(row.createdAt) === day,
  );
}

export function countIntentsAt(
  intents: IntentRecord[],
  pointId: string,
  startsAtIso: string,
): number {
  const day = localDayKey(startsAtIso);
  const hour = localHour(startsAtIso);
  const ids = new Set(
    intents
      .filter(
        (row) =>
          row.pointId === pointId &&
          localDayKey(row.startsAt) === day &&
          localHour(row.startsAt) === hour,
      )
      .map((row) => row.playerId),
  );
  return ids.size;
}

export function goingLabel(count: number): string {
  if (count === 0) return "0 vão";
  if (count === 1) return "1 vai";
  return `${count} vão`;
}
