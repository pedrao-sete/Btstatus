import type { SocialMatch } from "./demo-world";

export type ScoreDraft = {
  pointId: string;
  format: "one" | "bestof3";
  sets: { us: number; them: number }[];
  us: [string, string];
  them: [string, string];
};

/** Sets and sides from the score being corrected. */
export function correctionDraft(match: SocialMatch): ScoreDraft {
  return {
    pointId: match.pointId,
    format: match.format,
    sets: match.sets.map((set) => ({ us: set.us, them: set.them })),
    us: match.us,
    them: match.them,
  };
}
