/**
 * Check-ins are the next delivery. They stay out of the point catalog:
 * a check-in references a point id, it does not live inside the seed.
 */
export type CheckIn = {
  id: string;
  pointId: string;
  playerId: string;
  /** ISO-8601. */
  createdAt: string;
};

export type NewCheckIn = Omit<CheckIn, "id" | "createdAt">;
