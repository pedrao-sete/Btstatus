import { EMPTY_PRIVATE, type DollId, type SocialAssessment, type SocialMatch, type SocialProfile, type SocialState, type SocialXp } from "./demo-world";
import type { SkillLevel } from "./game";

export type ProfileRow = { user_id: string; apelido: string; doll: string; avatar_id?: string | null };
export type FriendshipRow = { id: string; from_id: string; to_id: string; status: "pending" | "accepted" };
export type MatchRow = {
  id: string;
  point_id: string;
  format: "one" | "bestof3";
  us_ids: string[];
  them_ids: string[];
  recorded_by: string;
  status: SocialMatch["status"];
  created_at: string;
  expires_at: string;
  confirmed_by: string | null;
};
export type SetRow = { match_id: string; set_index: number; us_games: number; them_games: number };
export type XpRow = {
  id: string;
  user_id: string;
  amount: number;
  reason: SocialXp["reason"];
  point_id: string | null;
  source_id: string;
  created_at: string;
};
export type AchievementRow = { user_id: string; achievement_id: string };
export type AssessmentRow = {
  user_id: string;
  saque: number;
  defesa: number;
  rede: number;
  resistencia: number;
  estilo: string | null;
};
export type DuoRow = {
  id: string;
  from_id: string;
  to_id: string;
  status: "pending" | "accepted" | "declined" | "expired";
  expires_at: string;
};

export type DuoInvite = DuoRow;

function dollOf(value: string): DollId {
  if (value === "rafa" || value === "lu" || value === "carol" || value === "biel") return value;
  return "rafa";
}

function levelOf(value: number): SkillLevel {
  if (value === 2 || value === 3) return value;
  return 1;
}

export function socialStateFromRows(input: {
  profiles: ProfileRow[];
  friendships: FriendshipRow[];
  matches: MatchRow[];
  sets: SetRow[];
  xp: XpRow[];
  achievements: AchievementRow[];
  assessments: AssessmentRow[];
  duoInvites?: DuoInvite[];
}): SocialState & { duoInvites: DuoInvite[] } {
  const profiles: SocialProfile[] = input.profiles.map((row) => ({
    id: row.user_id,
    apelido: row.apelido,
    name: row.apelido,
    doll: dollOf(row.doll),
    avatar: row.avatar_id || row.doll,
  }));
  const setsByMatch = new Map<string, SetRow[]>();
  for (const set of input.sets) {
    const list = setsByMatch.get(set.match_id) ?? [];
    list.push(set);
    setsByMatch.set(set.match_id, list);
  }
  const matches: SocialMatch[] = input.matches.map((row) => {
    const sets = (setsByMatch.get(row.id) ?? [])
      .slice()
      .sort((a, b) => a.set_index - b.set_index)
      .map((set) => ({ us: set.us_games, them: set.them_games }));
    return {
      id: row.id,
      pointId: row.point_id,
      format: row.format,
      sets,
      us: [row.us_ids[0] ?? "", row.us_ids[1] ?? ""],
      them: [row.them_ids[0] ?? "", row.them_ids[1] ?? ""],
      recordedBy: row.recorded_by,
      status: row.status,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      confirmedBy: row.confirmed_by,
    };
  });
  const xp: SocialXp[] = input.xp.map((row) => ({
    id: row.id,
    playerId: row.user_id,
    amount: row.amount,
    reason: row.reason,
    pointId: row.point_id,
    sourceId: row.source_id,
    createdAt: row.created_at,
  }));
  const assessments: SocialAssessment[] = input.assessments.map((row) => ({
    playerId: row.user_id,
    skills: {
      saque: levelOf(row.saque),
      defesa: levelOf(row.defesa),
      rede: levelOf(row.rede),
      resistencia: levelOf(row.resistencia),
    },
    estilo: row.estilo,
  }));
  return {
    profiles,
    friends: input.friendships.map((row) => ({
      id: row.id,
      fromId: row.from_id,
      toId: row.to_id,
      status: row.status,
    })),
    matches,
    xp,
    assessments,
    presence: [],
    unlocked: input.achievements.map((row) => ({ playerId: row.user_id, achievementId: row.achievement_id })),
    celebrations: [],
    duoInvites: input.duoInvites ?? [],
    recentCheckIns: [],
    recentIntents: [],
    favoritePointId: null,
    minePrivate: { ...EMPTY_PRIVATE },
  };
}

export function emptySocialState(): SocialState {
  return {
    profiles: [],
    friends: [],
    matches: [],
    xp: [],
    assessments: [],
    presence: [],
    unlocked: [],
    celebrations: [],
    duoInvites: [],
    recentCheckIns: [],
    recentIntents: [],
    favoritePointId: null,
    minePrivate: { ...EMPTY_PRIVATE },
  };
}

export function missingRelation(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "42703" ||
    error.code === "PGRST202" ||
    error.code === "PGRST205" ||
    error.code === "PGRST204" ||
    /does not exist|schema cache|could not find|column/i.test(error.message ?? "")
  );
}
