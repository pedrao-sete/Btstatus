import type { Skill, SkillLevel } from "./game";
import { playConfig } from "./play-config";
import { POINTS } from "./points";

export type DollId = "rafa" | "lu" | "carol" | "biel";

export const DOLLS: { id: DollId; name: string }[] = [
  { id: "rafa", name: "Boné coral" },
  { id: "lu", name: "Viseira azul" },
  { id: "carol", name: "Viseira verde" },
  { id: "biel", name: "Viseira amarela" },
];

export type SocialProfile = {
  id: string;
  apelido: string;
  name: string;
  /** Legacy doll id, or the compact modular avatar string stored in profiles.doll. */
  doll: DollId | string;
  avatar?: string;
};

/** Own private answers. Never attach these to another player's public profile. */
export type PrivateProfile = {
  birthDate: string | null;
  gender: "mulher" | "homem" | "nao_binario" | "prefiro_nao_dizer" | null;
  playCategory: "iniciante" | "d" | "c" | "b" | "a" | "pro" | null;
  dominantHand: "destra" | "canhota" | "ambidestra" | null;
  courtPreference: "coberta" | "aberta" | "tanto_faz" | null;
};

export const EMPTY_PRIVATE: PrivateProfile = {
  birthDate: null,
  gender: null,
  playCategory: null,
  dominantHand: null,
  courtPreference: null,
};

export type Friendship = {
  id: string;
  fromId: string;
  toId: string;
  status: "pending" | "accepted";
};

export type SocialMatch = {
  id: string;
  pointId: string;
  format: "one" | "bestof3";
  sets: { us: number; them: number }[];
  us: [string, string];
  them: [string, string];
  recordedBy: string;
  status: "pending" | "confirmed" | "expired" | "contested";
  createdAt: string;
  expiresAt: string;
  confirmedBy: string | null;
};

export type SocialXp = {
  id: string;
  playerId: string;
  amount: number;
  reason: "check_in" | "score" | "win" | "intent" | "achievement";
  pointId: string | null;
  sourceId: string;
  createdAt: string;
};

export type SocialAssessment = {
  playerId: string;
  skills: Record<Skill, SkillLevel>;
  estilo: string | null;
};

export type SocialPresence = {
  playerId: string;
  pointId: string;
  at: string;
  kind: "playing" | "intent";
};

export type Celebration = { kind: "level"; level: number; from: string } | { kind: "achievement"; id: string };

export type SocialState = {
  profiles: SocialProfile[];
  friends: Friendship[];
  matches: SocialMatch[];
  xp: SocialXp[];
  assessments: SocialAssessment[];
  presence: SocialPresence[];
  unlocked: { playerId: string; achievementId: string }[];
  celebrations: Celebration[];
  duoInvites: { id: string; from_id: string; to_id: string; status: "pending" | "accepted" | "declined" | "expired"; expires_at: string }[];
  recentCheckIns: { id: string; playerId: string; pointId: string; createdAt: string; verdict: "otimo" | "bom" | "arriscado" | "nao_recomendado" | null }[];
  recentIntents: { id: string; playerId: string; pointId: string; startsAt: string }[];
  favoritePointId: string | null;
  /** Only the signed-in player's private fields. Other users are never loaded here. */
  minePrivate: PrivateProfile;
};

export type DemoVariant = "full" | "amigos-vazio" | "dupla-vazio";

function at(now: Date, dayOffset: number, hour: number): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const [year, month, day] = fmt.format(now).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + dayOffset, hour + 3, 0, 0)).toISOString();
}

const people: SocialProfile[] = [
  { id: "me", apelido: "lucas.bt", name: "Lucas", doll: "rafa" },
  { id: "julia", apelido: "julia.bt", name: "Julia", doll: "lu" },
  { id: "rafa", apelido: "rafa.bt", name: "Rafa", doll: "rafa" },
  { id: "lu", apelido: "lu.bt", name: "Lu", doll: "lu" },
  { id: "carol", apelido: "carol.bt", name: "Carol", doll: "carol" },
  { id: "biel", apelido: "biel.bt", name: "Biel", doll: "biel" },
  { id: "dudu", apelido: "dudu.bt", name: "Dudu", doll: "rafa" },
  { id: "mari", apelido: "mari.bt", name: "Mari", doll: "carol" },
  { id: "teo", apelido: "teo.bt", name: "Téo", doll: "biel" },
  { id: "gabi", apelido: "gabi.bt", name: "Gabi", doll: "lu" },
];

export function buildDemoWorld(now: Date, variant: DemoVariant = "full"): SocialState {
  const weekly: { id: string; points: number }[] = [
    { id: "julia", points: 220 },
    { id: "rafa", points: 200 },
    { id: "biel", points: 180 },
    { id: "lu", points: 160 },
    { id: "me", points: 30 },
    { id: "carol", points: 110 },
    { id: "dudu", points: 90 },
    { id: "mari", points: 70 },
    { id: "teo", points: 40 },
    { id: "gabi", points: 20 },
  ];
  const xp: SocialXp[] = weekly.map((row) => ({
    id: `week-${row.id}`,
    playerId: row.id,
    amount: row.points,
    reason: "check_in",
    pointId: row.id === "me" ? "arena-santista" : "point-do-lelis",
    sourceId: `week-${row.id}`,
    createdAt: at(now, row.id === "me" ? 0 : -1, 15),
  }));
  xp.push({
    id: "lifetime-me",
    playerId: "me",
    amount: 1180,
    reason: "check_in",
    pointId: "point-do-lelis",
    sourceId: "lifetime-me",
    createdAt: at(now, -30, 11),
  });
  for (const pointId of POINTS.map((point) => point.id)) {
    xp.push({
      id: `orla-${pointId}`,
      playerId: "me",
      amount: playConfig.points.checkIn,
      reason: "check_in",
      pointId,
      sourceId: `orla-${pointId}`,
      createdAt: at(now, -40, 9),
    });
  }

  const matches: SocialMatch[] = [];
  for (let index = 0; index < 16; index += 1) {
    const win = index < 15;
    matches.push({
      id: `julia-${index}`,
      pointId: index % 2 === 0 ? "arena-santista" : "point-do-lelis",
      format: "one",
      sets: [{ us: win ? 6 : 4, them: win ? 4 : 6 }],
      us: ["me", "julia"],
      them: ["rafa", "lu"],
      recordedBy: "me",
      status: "confirmed",
      createdAt: at(now, -10 - index, 18),
      expiresAt: at(now, -8 - index, 18),
      confirmedBy: "rafa",
    });
  }
  matches.push({
    id: "carol-1",
    pointId: "familia-beach-tennis",
    format: "one",
    sets: [{ us: 6, them: 3 }],
    us: ["me", "carol"],
    them: ["biel", "dudu"],
    recordedBy: "me",
    status: "confirmed",
    createdAt: at(now, -3, 17),
    expiresAt: at(now, -1, 17),
    confirmedBy: "biel",
  });
  matches.push({
    id: "pending-me",
    pointId: "arena-santista",
    format: "one",
    sets: [{ us: 6, them: 4 }],
    us: ["me", "julia"],
    them: ["biel", "lu"],
    recordedBy: "me",
    status: "pending",
    createdAt: at(now, 0, 18),
    expiresAt: new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString(),
    confirmedBy: null,
  });
  matches.push({
    id: "pending-them",
    pointId: "arena-santista",
    format: "one",
    sets: [{ us: 6, them: 4 }],
    us: ["julia", "biel"],
    them: ["me", "lu"],
    recordedBy: "julia",
    status: "pending",
    createdAt: at(now, 0, 17),
    expiresAt: new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString(),
    confirmedBy: null,
  });

  const friends: Friendship[] = ["julia", "rafa", "lu", "carol", "biel", "dudu"].map((id) => ({
    id: `friend-${id}`,
    fromId: "me",
    toId: id,
    status: "accepted" as const,
  }));
  friends.push({ id: "pending-mari", fromId: "mari", toId: "me", status: "pending" });

  const state: SocialState = {
    profiles: people,
    friends: variant === "amigos-vazio" ? [] : friends,
    matches: variant === "amigos-vazio" ? [] : matches,
    xp: variant === "amigos-vazio" ? xp.filter((row) => row.playerId === "me") : xp,
    assessments: [
      { playerId: "me", skills: { saque: 2, defesa: 2, rede: 3, resistencia: 3 }, estilo: "equilibrada" },
      { playerId: "julia", skills: { saque: 3, defesa: 2, rede: 3, resistencia: 2 }, estilo: "ofensiva" },
    ],
    presence: [
      { playerId: "biel", pointId: "arena-santista", at: at(now, 0, 16), kind: "playing" },
      { playerId: "lu", pointId: "arena-santista", at: at(now, 0, 17), kind: "intent" },
      { playerId: "julia", pointId: "arena-santista", at: at(now, 0, 16), kind: "playing" },
    ],
    unlocked: [
      { playerId: "me", achievementId: "primeiro-check-in" },
      { playerId: "me", achievementId: "fiel" },
      { playerId: "me", achievementId: "primeira-vitoria" },
      { playerId: "me", achievementId: "dupla-entrosada" },
      { playerId: "me", achievementId: "orla" },
      { playerId: "me", achievementId: "cedo" },
    ],
    celebrations: [],
    duoInvites: [],
    recentCheckIns: [],
    recentIntents: [],
    favoritePointId: "point-do-lelis",
    minePrivate: { ...EMPTY_PRIVATE },
  };
  return state;
}

export function profileById(state: SocialState, id: string): SocialProfile | undefined {
  return state.profiles.find((profile) => profile.id === id);
}
