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
} as const;
