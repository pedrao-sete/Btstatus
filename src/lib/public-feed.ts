import type { SupabaseClient } from "@supabase/supabase-js";
import type { DollId, SocialProfile } from "./demo-world";
import { missingRelation } from "./social-remote";

export type PublicCheckIn = {
  id: string;
  playerId: string;
  pointId: string;
  createdAt: string;
};

export type PublicMatch = {
  id: string;
  pointId: string;
  playerIds: string[];
  createdAt: string;
};

export type PublicFeedData = {
  profiles: SocialProfile[];
  checkIns: PublicCheckIn[];
  matches: PublicMatch[];
};

function dollOf(value: string): DollId {
  if (value === "rafa" || value === "lu" || value === "carol" || value === "biel") return value;
  return "rafa";
}

export async function loadPublicFeed(supabase: SupabaseClient): Promise<PublicFeedData> {
  const [profiles, checks, matches] = await Promise.all([
    supabase.from("profiles").select("user_id,apelido,doll,avatar_id"),
    supabase.from("check_ins").select("id,user_id,point_id,created_at"),
    supabase.from("matches").select("id,point_id,us_ids,them_ids,status,created_at").eq("status", "confirmed"),
  ]);
  const profileRows = profiles.error
    ? await supabase.from("profiles").select("user_id,apelido,doll")
    : profiles;
  if (profileRows.error) throw profileRows.error;
  if (checks.error) throw checks.error;
  if (matches.error && !missingRelation(matches.error)) throw matches.error;

  return {
    profiles: (profileRows.data ?? []).map((row) => ({
      id: row.user_id as string,
      apelido: row.apelido as string,
      name: row.apelido as string,
      doll: dollOf(String(row.doll)),
      avatar: ("avatar_id" in row && row.avatar_id ? String(row.avatar_id) : String(row.doll)),
    })),
    checkIns: (checks.data ?? []).map((row) => ({
      id: row.id as string,
      playerId: row.user_id as string,
      pointId: row.point_id as string,
      createdAt: row.created_at as string,
    })),
    matches: matches.error
      ? []
      : (matches.data ?? []).map((row) => ({
          id: row.id as string,
          pointId: row.point_id as string,
          playerIds: [...((row.us_ids as string[]) ?? []), ...((row.them_ids as string[]) ?? [])],
          createdAt: row.created_at as string,
        })),
  };
}
