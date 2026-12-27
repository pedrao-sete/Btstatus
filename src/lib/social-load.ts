import type { SupabaseClient } from "@supabase/supabase-js";
import type { SocialState } from "./demo-world";
import {
  emptySocialState,
  missingRelation,
  socialStateFromRows,
  type AchievementRow,
  type AssessmentRow,
  type DuoInvite,
  type FriendshipRow,
  type MatchRow,
  type ProfileRow,
  type SetRow,
  type XpRow,
} from "./social-remote";

type CheckRow = {
  id: string;
  user_id: string;
  point_id: string;
  created_at: string;
  verdict?: string | null;
};
type IntentRow = { id: string; user_id: string; point_id: string; starts_at: string };

function verdictOf(value: string | null | undefined): SocialState["recentCheckIns"][number]["verdict"] {
  if (value === "otimo" || value === "bom" || value === "arriscado" || value === "nao_recomendado") return value;
  return null;
}

export async function loadSocialFromSupabase(supabase: SupabaseClient, meId: string): Promise<SocialState> {
  const [profiles, friendships, matches, xp, achievements, assessments, checks, intents] = await Promise.all([
    supabase.from("profiles").select("user_id,apelido,doll,favorite_point_id,avatar_id"),
    supabase.from("friendships").select("id,from_id,to_id,status"),
    supabase.from("matches").select("id,point_id,format,us_ids,them_ids,recorded_by,status,created_at,expires_at,confirmed_by"),
    supabase.from("xp_ledger").select("id,user_id,amount,reason,point_id,source_id,created_at"),
    supabase.from("achievements_unlocked").select("user_id,achievement_id"),
    supabase.from("self_assessments").select("user_id,saque,defesa,rede,resistencia,estilo"),
    supabase.from("check_ins").select("id,user_id,point_id,created_at,verdict"),
    supabase.from("play_intents").select("id,user_id,point_id,starts_at"),
  ]);

  let profileRows: { user_id: string; apelido: string; doll: string; favorite_point_id?: string | null; avatar_id?: string | null }[] =
    (profiles.data ?? []) as { user_id: string; apelido: string; doll: string; favorite_point_id?: string | null; avatar_id?: string | null }[];
  if (profiles.error && missingRelation(profiles.error)) {
    const withoutAvatar = await supabase.from("profiles").select("user_id,apelido,doll,favorite_point_id");
    if (!withoutAvatar.error) profileRows = withoutAvatar.data ?? [];
    else {
      const base = await supabase.from("profiles").select("user_id,apelido,doll");
      if (base.error) throw base.error;
      profileRows = base.data ?? [];
    }
  }
  if (profiles.error && !missingRelation(profiles.error)) throw profiles.error;
  if (friendships.error) throw friendships.error;
  if (matches.error) throw matches.error;
  if (xp.error) throw xp.error;
  if (achievements.error) throw achievements.error;
  if (assessments.error) throw assessments.error;

  const matchIds = (matches.data ?? []).map((row) => row.id);
  const sets = matchIds.length
    ? await supabase.from("match_sets").select("match_id,set_index,us_games,them_games").in("match_id", matchIds)
    : { data: [] as SetRow[], error: null };
  if (sets.error) throw sets.error;

  const duo = await supabase.from("duo_invites").select("id,from_id,to_id,status,expires_at");
  const duoInvites: DuoInvite[] = duo.error && missingRelation(duo.error) ? [] : ((duo.data ?? []) as DuoInvite[]);
  if (duo.error && !missingRelation(duo.error)) throw duo.error;

  let checkRows: CheckRow[] = [];
  if (checks.error && missingRelation(checks.error)) {
    const retry = await supabase.from("check_ins").select("id,user_id,point_id,created_at");
    if (retry.error) throw retry.error;
    checkRows = (retry.data ?? []) as CheckRow[];
  } else if (checks.error) {
    throw checks.error;
  } else {
    checkRows = (checks.data ?? []) as CheckRow[];
  }
  if (intents.error) throw intents.error;

  const state = socialStateFromRows({
    profiles: profileRows as ProfileRow[],
    friendships: (friendships.data ?? []) as FriendshipRow[],
    matches: (matches.data ?? []) as MatchRow[],
    sets: (sets.data ?? []) as SetRow[],
    xp: (xp.data ?? []) as XpRow[],
    achievements: (achievements.data ?? []) as AchievementRow[],
    assessments: (assessments.data ?? []) as AssessmentRow[],
    duoInvites,
  });

  const mine = (profileRows as { user_id: string; favorite_point_id?: string | null }[]).find((row) => row.user_id === meId);
  const recentCheckIns = checkRows.map((row) => ({
    id: row.id,
    playerId: row.user_id,
    pointId: row.point_id,
    createdAt: row.created_at,
    verdict: verdictOf(row.verdict),
  }));
  const recentIntents = ((intents.data ?? []) as IntentRow[]).map((row) => ({
    id: row.id,
    playerId: row.user_id,
    pointId: row.point_id,
    startsAt: row.starts_at,
  }));
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const presence = [
    ...recentCheckIns
      .filter((row) => saoDay(row.createdAt) === today)
      .map((row) => ({ playerId: row.playerId, pointId: row.pointId, at: row.createdAt, kind: "playing" as const })),
    ...recentIntents
      .filter((row) => new Date(row.startsAt).getTime() >= Date.now() - 60 * 60 * 1000)
      .map((row) => ({ playerId: row.playerId, pointId: row.pointId, at: row.startsAt, kind: "intent" as const })),
  ];

  return {
    ...state,
    recentCheckIns,
    recentIntents,
    presence,
    favoritePointId: mine?.favorite_point_id ?? null,
  };
}

function saoDay(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export { emptySocialState };
