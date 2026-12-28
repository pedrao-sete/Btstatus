import type { DollId, SocialProfile } from "./demo-world";
import { getPoint, POINTS } from "./points";
import type { PublicCheckIn, PublicMatch } from "./public-feed";

export type FeedPerson = {
  id: string;
  apelido: string;
  name: string;
  doll: DollId | string;
  avatar?: string;
  at?: string;
};

export type PointCheckInGroup = {
  pointId: string;
  pointName: string;
  pointKind: "beach" | "arena";
  count: number;
  people: FeedPerson[];
};

export type PlayCard = {
  id: string;
  playerId: string;
  name: string;
  pointId: string;
  count: number;
  text: string;
};

export function saoPauloDay(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function personOf(profiles: SocialProfile[], id: string): FeedPerson {
  const profile = profiles.find((item) => item.id === id);
  return {
    id,
    apelido: profile?.apelido ?? "jogador",
    name: profile?.name || profile?.apelido || "Jogador",
    doll: profile?.doll ?? "rafa",
    avatar: profile?.avatar ?? profile?.doll ?? "rafa",
  };
}

function place(pointId: string): string {
  const point = getPoint(pointId);
  if (!point) return "um point";
  return `${point.kind === "arena" ? "na" : "no"} ${point.name}`;
}

/** Today's check-ins grouped by point. Names are public apelidos only. */
export function groupTodayCheckIns(
  checkIns: PublicCheckIn[],
  profiles: SocialProfile[],
  now: Date,
): PointCheckInGroup[] {
  const today = saoPauloDay(now.toISOString());
  return POINTS.map((point) => {
    const rows = checkIns
      .filter((row) => row.pointId === point.id && saoPauloDay(row.createdAt) === today)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const people: FeedPerson[] = rows.map((row) => ({ ...personOf(profiles, row.playerId), at: row.createdAt, id: row.id }));
    return { pointId: point.id, pointName: point.name, pointKind: point.kind, count: rows.length, people };
  }).filter((group) => group.count > 0);
}

/** Recent confirmed plays, grouped by person and point. */
export function groupRecentPlays(matches: PublicMatch[], profiles: SocialProfile[], now: Date): PlayCard[] {
  const cutoff = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const counts = new Map<string, { playerId: string; pointId: string; count: number; at: string }>();
  for (const match of matches) {
    if (new Date(match.createdAt).getTime() < cutoff) continue;
    for (const playerId of match.playerIds) {
      const key = `${playerId}:${match.pointId}`;
      const current = counts.get(key);
      if (!current) counts.set(key, { playerId, pointId: match.pointId, count: 1, at: match.createdAt });
      else {
        current.count += 1;
        if (match.createdAt > current.at) current.at = match.createdAt;
      }
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((row) => {
      const person = personOf(profiles, row.playerId);
      const playWord = row.count === 1 ? "1 play" : `${row.count} plays`;
      return {
        id: `${row.playerId}:${row.pointId}`,
        playerId: row.playerId,
        name: person.name,
        pointId: row.pointId,
        count: row.count,
        text: `${person.name} já fez ${playWord} ${place(row.pointId)}.`,
      };
    });
}
