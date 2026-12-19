import { playConfig } from "./play-config";
import { POINTS } from "./points";

export const TIME_ZONE = "America/Sao_Paulo";

export type Skill = "saque" | "defesa" | "rede" | "resistencia";
export const SKILLS: Skill[] = ["saque", "defesa", "rede", "resistencia"];
export const SKILL_LABEL: Record<Skill, string> = {
  saque: "Saque",
  defesa: "Defesa",
  rede: "Rede",
  resistencia: "Resistência",
};
export const SKILL_WORD = ["", "evolução", "bom", "forte"] as const;
export type SkillLevel = 1 | 2 | 3;

export type XpReason = "check_in" | "score" | "win" | "intent" | "achievement";

export type XpEntry = {
  playerId: string;
  amount: number;
  reason: XpReason;
  createdAt: string;
  pointId?: string | null;
};

const NICK = /^[a-z0-9._]{3,20}$/;

export function nicknameProblem(value: string): string | null {
  const nick = value.trim();
  if (!nick) return "Mínimo de 3 caracteres";
  if (nick.length < 3) return "Mínimo de 3 caracteres";
  if (!NICK.test(nick)) return "Use só letras minúsculas, números, ponto e _";
  return null;
}

export function nicknameSuggestions(taken: string, isFree: (value: string) => boolean): string[] {
  const base = taken.replace(/[^a-z0-9._]/g, "").slice(0, 16) || "player";
  const ideas = [`${base}2`, `${base}.bt`, `${base}_bt`, `${base}.2`, `${base}3`];
  return ideas.filter((idea) => idea.length <= 20 && isFree(idea) && idea !== taken).slice(0, 3);
}

export function chemistryPercent(wins: number, games: number): number | null {
  if (games < 3) return null;
  return Math.round((100 * (wins + 2)) / (games + 4));
}

export function chemistryBand(percent: number): string {
  if (percent <= 39) return "Ainda se encontrando";
  if (percent <= 59) return "Boa base";
  if (percent <= 79) return "Entrosamento bom";
  return "Entrosamento excelente";
}

export function chemistryBasis(games: number): string {
  if (games === 1) return "Baseado em 1 jogo";
  return `Baseado em ${games} jogos`;
}

export function isValidSet(us: number, them: number): boolean {
  const hi = Math.max(us, them);
  const lo = Math.min(us, them);
  if (hi === 6 && lo <= 4) return true;
  if (hi === 7 && (lo === 5 || lo === 6)) return true;
  return false;
}

/** Super tie-break to 10, win by 2. */
export function isValidSuperTiebreak(us: number, them: number): boolean {
  const hi = Math.max(us, them);
  const lo = Math.min(us, them);
  return hi >= 10 && hi - lo >= 2;
}

export type SetScore = { us: number; them: number };

export function setError(sets: SetScore[], format: "one" | "bestof3", allowSuper: boolean = playConfig.superTiebreakAllowed): string | null {
  if (sets.length === 0) return "Set termina em 6 com 2 de vantagem, ou 7–5 / 7–6.";
  const limit = format === "one" ? 1 : 3;
  if (sets.length > limit) return "Set termina em 6 com 2 de vantagem, ou 7–5 / 7–6.";
  let usSets = 0;
  let themSets = 0;
  for (let index = 0; index < sets.length; index += 1) {
    const set = sets[index];
    const third = format === "bestof3" && index === 2;
    const ok = third && allowSuper ? isValidSet(set.us, set.them) || isValidSuperTiebreak(set.us, set.them) : isValidSet(set.us, set.them);
    if (!ok) return "Set termina em 6 com 2 de vantagem, ou 7–5 / 7–6.";
    if (index === 2 && usSets !== 1) return "Set termina em 6 com 2 de vantagem, ou 7–5 / 7–6.";
    if (set.us > set.them) usSets += 1;
    else themSets += 1;
    if (format === "bestof3" && index < 2 && (usSets === 2 || themSets === 2) && sets.length > index + 1) {
      return "Set termina em 6 com 2 de vantagem, ou 7–5 / 7–6.";
    }
  }
  if (format === "bestof3" && sets.length === 2 && usSets === 1 && themSets === 1) {
    return "Set termina em 6 com 2 de vantagem, ou 7–5 / 7–6.";
  }
  if (format === "bestof3" && sets.length < 2) return "Set termina em 6 com 2 de vantagem, ou 7–5 / 7–6.";
  return null;
}

export function matchWinner(sets: SetScore[]): "us" | "them" {
  let us = 0;
  let them = 0;
  for (const set of sets) {
    if (set.us > set.them) us += 1;
    else them += 1;
  }
  return us >= them ? "us" : "them";
}

export function addXp(total: number, amount: number): number {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("XP só soma");
  }
  return total + amount;
}

export function sumXp(entries: XpEntry[], playerId?: string): number {
  return entries.reduce((total, entry) => {
    if (playerId && entry.playerId !== playerId) return total;
    if (entry.amount <= 0) throw new Error("XP só soma");
    return total + entry.amount;
  }, 0);
}

export type LevelInfo = { n: number; name: string; xp: number };

export function levelForXp(xp: number, levels: readonly LevelInfo[] = playConfig.levels): {
  current: LevelInfo;
  next: LevelInfo | null;
  into: number;
  span: number;
} {
  let current = levels[0];
  for (const level of levels) {
    if (xp >= level.xp) current = level;
  }
  const next = levels.find((level) => level.xp > xp) ?? null;
  const floor = current.xp;
  const ceil = next?.xp ?? current.xp;
  return { current, next, into: xp - floor, span: Math.max(1, ceil - floor) };
}

type Zoned = { year: number; month: number; day: number; hour: number; weekday: string };

export function saoPauloParts(date: Date): Zoned {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  });
  const bag = Object.fromEntries(fmt.formatToParts(date).map((part) => [part.type, part.value]));
  return {
    year: Number(bag.year),
    month: Number(bag.month),
    day: Number(bag.day),
    hour: Number(bag.hour),
    weekday: bag.weekday,
  };
}

/** Instant of Monday 00:00 America/Sao_Paulo for the week that contains `date`. */
export function weekStart(date: Date): Date {
  const parts = saoPauloParts(date);
  const index: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
  const back = index[parts.weekday] ?? 0;
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day - back, 3, 0, 0));
}

export function weekEnd(date: Date): Date {
  return new Date(weekStart(date).getTime() + 7 * 24 * 60 * 60 * 1000);
}

export function inCurrentWeek(iso: string, now: Date): boolean {
  const time = new Date(iso).getTime();
  return time >= weekStart(now).getTime() && time < weekEnd(now).getTime();
}

export function weekLabel(now: Date): { range: string; closes: string } {
  const start = weekStart(now);
  const end = new Date(weekEnd(now).getTime() - 60 * 1000);
  const a = saoPauloParts(start);
  const b = saoPauloParts(end);
  return { range: `${a.day}–${b.day}/${b.month}`, closes: "fecha dom, 23h59" };
}

export type RankRow = { playerId: string; points: number; position: number; reachedAt: string };

export function rankWeekly(entries: XpEntry[], now: Date, pointId?: string): RankRow[] {
  const scoped = entries.filter(
    (entry) => inCurrentWeek(entry.createdAt, now) && (pointId ? entry.pointId === pointId : true),
  );
  const grouped = new Map<string, { points: number; reachedAt: string }>();
  const ordered = [...scoped].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const entry of ordered) {
    const current = grouped.get(entry.playerId) ?? { points: 0, reachedAt: entry.createdAt };
    current.points += entry.amount;
    current.reachedAt = entry.createdAt;
    grouped.set(entry.playerId, current);
  }
  const sorted = [...grouped.entries()].sort((a, b) => {
    if (b[1].points !== a[1].points) return b[1].points - a[1].points;
    return a[1].reachedAt.localeCompare(b[1].reachedAt);
  });
  let position = 0;
  let lastPoints = -1;
  let lastReached = "";
  return sorted.map(([playerId, row], index) => {
    if (row.points !== lastPoints || row.reachedAt !== lastReached) position = index + 1;
    lastPoints = row.points;
    lastReached = row.reachedAt;
    return { playerId, points: row.points, position, reachedAt: row.reachedAt };
  });
}

export type AchievementId =
  | "primeiro-check-in"
  | "fiel"
  | "semanas"
  | "leu-o-tempo"
  | "primeira-vitoria"
  | "dupla-entrosada"
  | "dez-partidas"
  | "orla"
  | "cedo"
  | "jogo-limpo";

export type AchievementDef = {
  id: AchievementId;
  name: string;
  icon: string;
  rule: string;
};

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "primeiro-check-in", name: "Primeiro check-in", icon: "pin", rule: "Fazer o primeiro check-in" },
  { id: "fiel", name: "Fiel ao point", icon: "estrela", rule: "5 check-ins no mesmo point" },
  { id: "semanas", name: "3 semanas seguidas", icon: "chama", rule: "Check-in em 3 semanas seguidas" },
  { id: "leu-o-tempo", name: "Leu o tempo", icon: "nuvem-sol", rule: "5 jogos em horário ótimo pro play" },
  { id: "primeira-vitoria", name: "Primeira vitória", icon: "trofeu", rule: "Primeira vitória confirmada" },
  { id: "dupla-entrosada", name: "Dupla entrosada", icon: "coracao", rule: "Química de 80% ou mais" },
  { id: "dez-partidas", name: "10 partidas", icon: "raquete", rule: "10 partidas confirmadas" },
  { id: "orla", name: "Rodou a orla", icon: "bola-24", rule: "Jogar em todos os points" },
  { id: "cedo", name: "Cedo na areia", icon: "sol", rule: "Check-in antes das 8h" },
  { id: "jogo-limpo", name: "Jogo limpo", icon: "escudo-24", rule: "10 placares confirmados sem contestação" },
];

export type UnlockInput = {
  checkIns: { pointId: string; at: string; verdict: "otimo" | "bom" | "arriscado" | "nao_recomendado" | null }[];
  confirmedMatches: number;
  wins: number;
  chemistryAtLeast80: boolean;
  confirmedWithoutContest: number;
  contested: number;
};

export function unlockedAchievements(input: UnlockInput): AchievementId[] {
  const ids: AchievementId[] = [];
  if (input.checkIns.length >= 1) ids.push("primeiro-check-in");
  const byPoint = new Map<string, number>();
  for (const row of input.checkIns) byPoint.set(row.pointId, (byPoint.get(row.pointId) ?? 0) + 1);
  if ([...byPoint.values()].some((count) => count >= 5)) ids.push("fiel");
  const weeks = new Set(input.checkIns.map((row) => weekStart(new Date(row.at)).toISOString()));
  const ordered = [...weeks].sort();
  let streak = 1;
  for (let index = 1; index < ordered.length; index += 1) {
    const prev = new Date(ordered[index - 1]).getTime();
    const next = new Date(ordered[index]).getTime();
    streak = next - prev === 7 * 24 * 60 * 60 * 1000 ? streak + 1 : 1;
    if (streak >= 3) break;
  }
  if (ordered.length >= 3 && streak >= 3) ids.push("semanas");
  const otimo = input.checkIns.filter((row) => row.verdict === "otimo").length;
  if (otimo >= 5) ids.push("leu-o-tempo");
  if (input.wins >= 1) ids.push("primeira-vitoria");
  if (input.chemistryAtLeast80) ids.push("dupla-entrosada");
  if (input.confirmedMatches >= 10) ids.push("dez-partidas");
  const points = new Set(input.checkIns.map((row) => row.pointId));
  if (POINTS.every((point) => points.has(point.id))) ids.push("orla");
  if (input.checkIns.some((row) => saoPauloParts(new Date(row.at)).hour < 8)) ids.push("cedo");
  if (input.confirmedWithoutContest >= 10 && input.contested === 0) ids.push("jogo-limpo");
  return ids;
}

export function pointsFor(reason: XpReason): number {
  if (reason === "check_in") return playConfig.points.checkIn;
  if (reason === "score") return playConfig.points.scoreConfirmed;
  if (reason === "win") return playConfig.points.win;
  if (reason === "intent") return playConfig.points.intentKept;
  return playConfig.points.achievement;
}

export function pairStrengths(
  mine: Record<Skill, SkillLevel>,
  theirs: Record<Skill, SkillLevel>,
): { skill: Skill; mine: SkillLevel; theirs: SkillLevel }[] {
  return SKILLS.map((skill) => ({ skill, score: mine[skill] + theirs[skill], mine: mine[skill], theirs: theirs[skill] }))
    .filter((row) => row.score >= 4)
    .sort((a, b) => b.score - a.score || SKILLS.indexOf(a.skill) - SKILLS.indexOf(b.skill))
    .slice(0, 3)
    .map(({ skill, mine: mineLevel, theirs: theirLevel }) => ({ skill, mine: mineLevel, theirs: theirLevel }));
}

/** Easy to edit. Shown on the pair screen after both players save a self-assessment. */
export const PAIR_PROFILE_COPY = {
  ofensiva: "Dupla mais ofensiva",
  defensiva: "Dupla mais defensiva",
  equilibrada: "os dois jogam parecido",
  desequilibrada: "um puxa mais o jogo que o outro",
} as const;

export function pairProfile(mine: Record<Skill, SkillLevel>, theirs: Record<Skill, SkillLevel>): string {
  const attack = (mine.saque + mine.rede + theirs.saque + theirs.rede) / 4;
  const mineSum = SKILLS.reduce((sum, skill) => sum + mine[skill], 0);
  const theirSum = SKILLS.reduce((sum, skill) => sum + theirs[skill], 0);
  const style = attack >= 2.5 ? PAIR_PROFILE_COPY.ofensiva : PAIR_PROFILE_COPY.defensiva;
  const balance = Math.abs(mineSum - theirSum) <= 2 ? PAIR_PROFILE_COPY.equilibrada : PAIR_PROFILE_COPY.desequilibrada;
  return `${style}, ${balance}`;
}

export function achievementProgress(
  id: AchievementId,
  input: UnlockInput,
): { current: number; target: number } {
  const byPoint = new Map<string, number>();
  for (const row of input.checkIns) byPoint.set(row.pointId, (byPoint.get(row.pointId) ?? 0) + 1);
  const bestPoint = Math.max(0, ...byPoint.values());
  const visited = POINTS.filter((point) => byPoint.has(point.id)).length;
  const otimo = input.checkIns.filter((row) => row.verdict === "otimo").length;
  if (id === "primeiro-check-in") return { current: Math.min(1, input.checkIns.length), target: 1 };
  if (id === "fiel") return { current: Math.min(5, bestPoint), target: 5 };
  if (id === "semanas") return { current: Math.min(3, new Set(input.checkIns.map((row) => weekStart(new Date(row.at)).toISOString())).size), target: 3 };
  if (id === "leu-o-tempo") return { current: Math.min(5, otimo), target: 5 };
  if (id === "primeira-vitoria") return { current: Math.min(1, input.wins), target: 1 };
  if (id === "dupla-entrosada") return { current: input.chemistryAtLeast80 ? 1 : 0, target: 1 };
  if (id === "dez-partidas") return { current: Math.min(10, input.confirmedMatches), target: 10 };
  if (id === "orla") return { current: visited, target: POINTS.length };
  if (id === "cedo") return { current: input.checkIns.some((row) => saoPauloParts(new Date(row.at)).hour < 8) ? 1 : 0, target: 1 };
  return { current: Math.min(10, input.confirmedWithoutContest), target: 10 };
}
