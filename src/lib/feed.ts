import type { SocialMatch, SocialProfile, SocialState } from "./demo-world";
import { getPoint } from "./points";

export type FeedItem = {
  id: string;
  kind: "check_in" | "favorite" | "match" | "intent";
  playerId: string;
  playerName: string;
  pointId: string | null;
  at: string;
  text: string;
  highlight: boolean;
};

function friendIds(state: SocialState, meId: string): Set<string> {
  const ids = new Set<string>();
  for (const row of state.friends) {
    if (row.status !== "accepted") continue;
    if (row.fromId === meId) ids.add(row.toId);
    if (row.toId === meId) ids.add(row.fromId);
  }
  return ids;
}

function nameOf(profiles: SocialProfile[], id: string): string {
  return profiles.find((profile) => profile.id === id)?.name ?? "Amigo";
}

function place(pointId: string): string {
  const point = getPoint(pointId);
  if (!point) return "um point";
  return `${point.kind === "arena" ? "na" : "no"} ${point.name}`;
}

function saoPauloDay(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

/** Favorite is the point the player marked, otherwise the one with the most of their own check-ins. */
export function favoritePointId(state: SocialState, meId: string): string | null {
  if (state.favoritePointId) return state.favoritePointId;
  const counts = new Map<string, number>();
  for (const row of state.recentCheckIns) {
    if (row.playerId !== meId) continue;
    counts.set(row.pointId, (counts.get(row.pointId) ?? 0) + 1);
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const [pointId, count] of counts) {
    if (count > bestCount) {
      best = pointId;
      bestCount = count;
    }
  }
  return best;
}

export function buildFeed(state: SocialState, meId: string | null): FeedItem[] {
  if (!meId) return [];
  const friends = friendIds(state, meId);
  if (friends.size === 0) return [];
  const favorite = favoritePointId(state, meId);
  const items: FeedItem[] = [];

  for (const row of state.recentCheckIns) {
    if (!friends.has(row.playerId)) continue;
    const onFavorite = Boolean(favorite && row.pointId === favorite);
    const who = nameOf(state.profiles, row.playerId);
    items.push({
      id: `check:${row.id}`,
      kind: onFavorite ? "favorite" : "check_in",
      playerId: row.playerId,
      playerName: who,
      pointId: row.pointId,
      at: row.createdAt,
      text: onFavorite
        ? `${who} fez check-in no seu point favorito, ${getPoint(row.pointId)?.name ?? "um point"}.`
        : `${who} deu check-in ${place(row.pointId)}.`,
      highlight: onFavorite,
    });
  }

  const matchesByFriendDay = new Map<string, SocialMatch[]>();
  for (const match of state.matches) {
    if (match.status !== "confirmed") continue;
    const players = [...match.us, ...match.them];
    for (const playerId of players) {
      if (!friends.has(playerId)) continue;
      const key = `${playerId}:${saoPauloDay(match.createdAt)}`;
      const list = matchesByFriendDay.get(key) ?? [];
      list.push(match);
      matchesByFriendDay.set(key, list);
    }
  }
  for (const [key, matches] of matchesByFriendDay) {
    const playerId = key.split(":")[0] ?? "";
    const latest = [...matches].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    if (!latest) continue;
    const who = nameOf(state.profiles, playerId);
    const count = matches.length;
    items.push({
      id: `match:${key}`,
      kind: "match",
      playerId,
      playerName: who,
      pointId: latest.pointId,
      at: latest.createdAt,
      text: count === 1 ? `${who} jogou 1 partida ${place(latest.pointId)}.` : `${who} jogou ${count} partidas.`,
      highlight: false,
    });
  }

  for (const row of state.recentIntents) {
    if (!friends.has(row.playerId)) continue;
    const who = nameOf(state.profiles, row.playerId);
    items.push({
      id: `intent:${row.id}`,
      kind: "intent",
      playerId: row.playerId,
      playerName: who,
      pointId: row.pointId,
      at: row.startsAt,
      text: `${who} marcou que vai jogar ${place(row.pointId)}.`,
      highlight: false,
    });
  }

  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 40);
}
