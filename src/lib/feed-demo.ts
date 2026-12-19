import type { SocialProfile } from "./demo-world";
import type { PublicCheckIn, PublicMatch } from "./public-feed";

/** Turn this off to hide the example feed. Real Supabase rows always win when they exist. */
export const ENABLE_FEED_DEMO_DATA = true;

export const FEED_DEMO_LABEL = "Dados de exemplo (teste)";

const PEOPLE: SocialProfile[] = [
  { id: "demo-pedrao", apelido: "Pedrão", name: "Pedrão", doll: "rafa" },
  { id: "demo-jujuba", apelido: "Jujuba", name: "Jujuba", doll: "lu" },
  { id: "demo-nicao", apelido: "Nicão", name: "Nicão", doll: "biel" },
  { id: "demo-vitao", apelido: "Vitão", name: "Vitão", doll: "carol" },
];

function atHour(now: Date, hour: number, minute: number): string {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const utcHour = hour + 3;
  return `${day}T${String(utcHour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00.000Z`;
}

export function feedDemoData(now: Date): {
  profiles: SocialProfile[];
  checkIns: PublicCheckIn[];
  matches: PublicMatch[];
} {
  const checkIns: PublicCheckIn[] = [
    { id: "demo-c1", playerId: "demo-pedrao", pointId: "point-do-italiano", createdAt: atHour(now, 8, 10) },
    { id: "demo-c2", playerId: "demo-jujuba", pointId: "point-do-italiano", createdAt: atHour(now, 8, 40) },
    { id: "demo-c3", playerId: "demo-nicao", pointId: "point-do-italiano", createdAt: atHour(now, 9, 5) },
    { id: "demo-c4", playerId: "demo-vitao", pointId: "point-do-italiano", createdAt: atHour(now, 9, 20) },
    { id: "demo-c5", playerId: "demo-pedrao", pointId: "point-do-italiano", createdAt: atHour(now, 10, 0) },
    { id: "demo-c6", playerId: "demo-jujuba", pointId: "point-do-lelis", createdAt: atHour(now, 8, 15) },
    { id: "demo-c7", playerId: "demo-nicao", pointId: "point-do-lelis", createdAt: atHour(now, 9, 0) },
    { id: "demo-c8", playerId: "demo-vitao", pointId: "point-do-lelis", createdAt: atHour(now, 9, 45) },
    { id: "demo-c9", playerId: "demo-pedrao", pointId: "arena-santista", createdAt: atHour(now, 10, 10) },
    { id: "demo-c10", playerId: "demo-jujuba", pointId: "arena-santista", createdAt: atHour(now, 10, 30) },
  ];
  const matches: PublicMatch[] = [
    {
      id: "demo-m1",
      pointId: "point-do-italiano",
      playerIds: ["demo-pedrao", "demo-jujuba"],
      createdAt: atHour(now, 11, 0),
    },
    {
      id: "demo-m2",
      pointId: "point-do-italiano",
      playerIds: ["demo-pedrao", "demo-nicao"],
      createdAt: atHour(now, 12, 0),
    },
    {
      id: "demo-m3",
      pointId: "arena-santista",
      playerIds: ["demo-jujuba", "demo-vitao"],
      createdAt: atHour(now, 11, 30),
    },
    {
      id: "demo-m4",
      pointId: "point-do-lelis",
      playerIds: ["demo-nicao", "demo-vitao"],
      createdAt: atHour(now, 10, 40),
    },
    {
      id: "demo-m5",
      pointId: "point-do-lelis",
      playerIds: ["demo-vitao", "demo-pedrao"],
      createdAt: atHour(now, 12, 20),
    },
    {
      id: "demo-m6",
      pointId: "point-do-lelis",
      playerIds: ["demo-vitao", "demo-jujuba"],
      createdAt: atHour(now, 13, 0),
    },
  ];
  return { profiles: PEOPLE, checkIns, matches };
}

/** Use example rows only when the flag is on and there is no real check-in or play. */
export function chooseFeedData(
  real: { profiles: SocialProfile[]; checkIns: PublicCheckIn[]; matches: PublicMatch[] },
  now: Date,
  enabled = ENABLE_FEED_DEMO_DATA,
): {
  demo: boolean;
  profiles: SocialProfile[];
  checkIns: PublicCheckIn[];
  matches: PublicMatch[];
} {
  const hasReal = real.checkIns.length > 0 || real.matches.length > 0;
  if (!enabled || hasReal) return { demo: false, ...real };
  return { demo: true, ...feedDemoData(now) };
}
