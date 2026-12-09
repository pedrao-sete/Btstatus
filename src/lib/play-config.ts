/**
 * Decisions Pedrão has not locked. Change the numbers here.
 * Invite copy is a placeholder until another pass writes it.
 */
export const playConfig = {
  /** Meters from the point pin. A check-in farther than this is refused. */
  checkInRadiusMeters: 200,
  /** GPS accuracy worse than this asks the player to try again in the open. */
  maxGpsAccuracyMeters: 50,
  /** Points granted for one accepted check-in. Gamification still decides repeats. */
  pointsPerCheckIn: 10,
  /** One accepted check-in per point per local day, until the points rule exists. */
  oneCheckInPerPointPerDay: true,
  /** Magic link lifetime. */
  magicLinkTtlMs: 15 * 60 * 1000,
  /** Wait before the resend button is enabled. */
  magicLinkResendMs: 60 * 1000,
  share: {
    title: "Bora pro play",
    text: "Bora jogar? O texto do convite ainda vai ser escrito.",
  },
  /**
   * Provisional points. Check-in +10 is already in the app.
   * The SQL migration repeats these numbers and must be edited together.
   */
  points: {
    checkIn: 10,
    scoreConfirmed: 5,
    win: 3,
    intentKept: 5,
    achievement: 20,
  },
  /** XP thresholds. XP is the lifetime sum and never resets. */
  levels: [
    { n: 1, name: "Areia", xp: 0 },
    { n: 2, name: "Onda", xp: 150 },
    { n: 3, name: "Coqueiro", xp: 400 },
    { n: 4, name: "Sol", xp: 800 },
    { n: 5, name: "Lenda da orla", xp: 1500 },
  ],
  /** One opponent confirmation. The request expires after this many hours. */
  scoreConfirmationsRequired: 1,
  scoreExpiryHours: 48,
  /** Third set of a best-of-3 may be a super tie-break to 10. */
  superTiebreakAllowed: true,
  /** A score with someone who is not a friend is refused while this is false. */
  scoreWithNonFriends: false,
  /** Per-point ranking is the weekly points earned at that point. */
  rankingPerPoint: "weekly",
  /** "Rodou a orla" uses the four points named in the entrega 3 spec. */
  orlaPointIds: ["point-do-lelis", "point-do-italiano", "arena-santista", "familia-beach-tennis"],
  invite: {
    text: "[TEXTO DO CONVITE · placeholder, a lia escreve]",
    linkLabel: "[link do convite]",
  },
} as const;
