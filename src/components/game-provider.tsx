"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { devAuthEnabled } from "@/lib/auth-mode";
import {
  buildDemoWorld,
  EMPTY_PRIVATE,
  type DemoVariant,
  type DollId,
  type PrivateProfile,
  type SocialMatch,
  type SocialState,
  profileById,
} from "@/lib/demo-world";
import { addXp, levelForXp, pointsFor, setError, sumXp, unlockedAchievements, type Skill, type SkillLevel } from "@/lib/game";
import { playConfig } from "@/lib/play-config";
import { usePlaySession } from "@/components/play-session";
import { browserSupabase } from "@/lib/supabase-browser";
import { loadSocialFromSupabase } from "@/lib/social-load";
import { emptySocialState, missingRelation } from "@/lib/social-remote";
import { SESSION_EXPIRED_MESSAGE, missingOptionalSchema, withSavedProfile } from "@/lib/profile-save";
import { readStoredAvatar, writeStoredAvatar } from "@/lib/avatar-modular";
import type { CommunityStats } from "@/lib/community";

const KEY = "bpp-social-v1";

type Stored = { useDemo?: boolean; variant?: DemoVariant; state?: SocialState };

function devOn(): boolean {
  return devAuthEnabled({ nodeEnv: process.env.NODE_ENV, flag: process.env.NEXT_PUBLIC_DEV_AUTH });
}

function readStored(): Stored {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KEY) || "{}") as Stored;
  } catch {
    return {};
  }
}

function normalize(state: SocialState | undefined): SocialState {
  const base = emptySocialState();
  if (!state) return base;
  return {
    ...base,
    ...state,
    duoInvites: state.duoInvites ?? [],
    recentCheckIns: state.recentCheckIns ?? [],
    recentIntents: state.recentIntents ?? [],
    favoritePointId: state.favoritePointId ?? null,
    minePrivate: state.minePrivate ?? { ...EMPTY_PRIVATE },
  };
}

function resolveState(stored: Stored): SocialState {
  if (stored.useDemo) {
    if (!devOn()) return emptySocialState();
    return normalize(buildDemoWorld(new Date(), stored.variant ?? "full"));
  }
  return normalize(stored.state);
}

type GameApi = {
  ready: boolean;
  dev: boolean;
  meId: string | null;
  state: SocialState;
  community: CommunityStats | null;
  communityNote: string | null;
  nickFree: (apelido: string) => boolean;
  saveProfile: (apelido: string, doll: DollId | string, avatar?: string) => Promise<void>;
  savePrivate: (fields: PrivateProfile) => Promise<void>;
  setFavorite: (pointId: string | null) => Promise<void>;
  sendRequest: (apelido: string) => Promise<"sent" | "missing" | "already" | "self">;
  accept: (id: string) => Promise<void>;
  decline: (id: string) => Promise<void>;
  registerMatch: (match: Omit<SocialMatch, "id" | "createdAt" | "expiresAt" | "status" | "confirmedBy" | "recordedBy">) => Promise<string | null>;
  confirmMatch: (id: string) => Promise<void>;
  correctMatch: (id: string, sets: { us: number; them: number }[]) => Promise<void>;
  saveSkills: (skills: Record<Skill, SkillLevel>, estilo: string) => void;
  noteCheckIn: (input: { pointId: string; at: string; verdict: "otimo" | "bom" | "arriscado" | "nao_recomendado" | null }) => void;
  sendDuoInvite: (toId: string) => Promise<void>;
  respondDuoInvite: (id: string, status: "accepted" | "declined") => Promise<void>;
  dismissCelebrations: () => void;
  reload: () => Promise<void>;
};

const GameContext = createContext<GameApi | null>(null);

export function useGame(): GameApi {
  const value = useContext(GameContext);
  if (!value) throw new Error("useGame fora do provider");
  return value;
}

function materialize(stored: Stored): { stored: Stored; state: SocialState } {
  const state = resolveState(stored);
  if (stored.useDemo) return { stored: { state }, state };
  return { stored, state };
}

export function GameProvider({ children }: { children: ReactNode }) {
  const session = usePlaySession();
  const [stored, setStored] = useState<Stored>({});
  const storedRef = useRef(stored);
  const [remote, setRemote] = useState<SocialState>(emptySocialState);
  const [ready, setReady] = useState(false);
  const [community, setCommunity] = useState<CommunityStats | null>(null);
  const [communityNote, setCommunityNote] = useState<string | null>(null);
  const dev = devOn();
  const remoteMode = session.mode === "supabase";

  async function reloadRemote(userId: string) {
    const supabase = browserSupabase();
    if (!supabase) return;
    const next = await loadSocialFromSupabase(supabase, userId);
    const storedAvatar = readStoredAvatar(userId);
    if (storedAvatar) {
      next.profiles = next.profiles.map((profile) =>
        profile.id === userId && !profile.avatar?.startsWith("m1.") ? { ...profile, avatar: storedAvatar } : profile,
      );
    }
    const priv = await supabase.from("profile_private").select("birth_date,gender,play_category,dominant_hand,court_preference").eq("user_id", userId).maybeSingle();
    if (!priv.error && priv.data) {
      next.minePrivate = {
        birthDate: priv.data.birth_date ?? null,
        gender: priv.data.gender ?? null,
        playCategory: priv.data.play_category ?? null,
        dominantHand: priv.data.dominant_hand ?? null,
        courtPreference: priv.data.court_preference ?? null,
      };
    }
    const stats = await supabase.rpc("community_stats");
    if (stats.error) {
      setCommunity(null);
      setCommunityNote(missingRelation(stats.error) ? "Os números da comunidade aparecem quando a atualização do banco estiver no ar." : "Não deu pra ler os números da comunidade.");
    } else {
      const row = stats.data as {
        age_sample?: number;
        average_age?: number | null;
        region_sample?: number;
        top_region?: string | null;
        top_region_count?: number | null;
      } | null;
      setCommunity({
        ageSample: row?.age_sample ?? 0,
        averageAge: row?.average_age ?? null,
        regionSample: row?.region_sample ?? 0,
        topRegion: row?.top_region ?? null,
        topRegionCount: row?.top_region_count ?? null,
      });
      setCommunityNote(null);
    }
    try {
      const refresh = await supabase.rpc("refresh_progress");
      if (!refresh.error) {
        const again = await loadSocialFromSupabase(supabase, userId);
        again.minePrivate = next.minePrivate;
        setRemote(again);
        return;
      }
    } catch {
      /* refresh_progress is optional until the migration is applied. */
    }
    setRemote(next);
  }

  useEffect(() => {
    if (remoteMode) return;
    const timer = window.setTimeout(() => {
      const next = readStored();
      storedRef.current = next;
      setStored(next);
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [remoteMode]);

  useEffect(() => {
    if (!remoteMode || !session.ready) return;
    if (!session.session) {
      const timer = window.setTimeout(() => {
        setRemote(emptySocialState());
        setCommunity(null);
        setCommunityNote(null);
        setReady(true);
      }, 0);
      return () => window.clearTimeout(timer);
    }
    let cancel = false;
    const userId = session.session.id;
    const timer = window.setTimeout(() => {
      void reloadRemote(userId)
        .catch(() => {
          if (!cancel) setRemote(emptySocialState());
        })
        .finally(() => {
          if (!cancel) setReady(true);
        });
    }, 0);
    return () => {
      cancel = true;
      window.clearTimeout(timer);
    };
  }, [remoteMode, session.ready, session.session]);

  const localState = useMemo(() => resolveState(stored), [stored]);
  const state = remoteMode ? remote : localState;
  const meId = session.session?.id ?? null;

  function write(next: Stored) {
    storedRef.current = next;
    setStored(next);
    if (typeof window !== "undefined") window.localStorage.setItem(KEY, JSON.stringify(next));
  }

  function update(mutator: (current: SocialState) => SocialState) {
    if (remoteMode) {
      setRemote((current) => mutator(current));
      return;
    }
    const base = materialize(storedRef.current);
    write({ state: mutator(base.state) });
  }

  const api: GameApi = {
    ready: ready && session.ready,
    dev,
    meId,
    state,
    community,
    communityNote,
    nickFree: (apelido) => !state.profiles.some((profile) => profile.apelido === apelido && profile.id !== meId),
    reload: async () => {
      if (remoteMode && meId) await reloadRemote(meId);
    },
    saveProfile: async (apelido, doll, avatar) => {
      if (!meId) throw new Error(SESSION_EXPIRED_MESSAGE);
      const encoded = avatar || doll;
      writeStoredAvatar(meId, encoded);
      const profile = { id: meId, apelido, name: apelido, doll: encoded, avatar: encoded };
      if (remoteMode) {
        const supabase = browserSupabase();
        if (!supabase) throw new Error(SESSION_EXPIRED_MESSAGE);
        const payload = { user_id: meId, apelido, doll: encoded };
        let { error } = await supabase.from("profiles").upsert(payload);
        if (error && (error.code === "23514" || /profiles_doll_check/i.test(error.message ?? ""))) {
          ({ error } = await supabase.from("profiles").upsert({ user_id: meId, apelido, doll }));
        }
        if (error) throw error;
        update((current) => ({ ...current, profiles: withSavedProfile(current.profiles, profile) }));
        try {
          await reloadRemote(meId);
        } catch {
          /* The profile row is already saved; a later read must not undo that. */
        }
        update((current) => ({
          ...current,
          profiles: withSavedProfile(
            current.profiles.some((item) => item.id === meId) ? current.profiles : withSavedProfile(current.profiles, profile),
            profile,
          ),
        }));
        return;
      }
      update((current) => ({ ...current, profiles: withSavedProfile(current.profiles, profile) }));
    },
    savePrivate: async (fields) => {
      if (!meId) return;
      if (remoteMode) {
        try {
          const supabase = browserSupabase();
          if (!supabase) {
            update((current) => ({ ...current, minePrivate: fields }));
            return;
          }
          const { error } = await supabase.from("profile_private").upsert({
            user_id: meId,
            birth_date: fields.birthDate,
            gender: fields.gender,
            play_category: fields.playCategory,
            dominant_hand: fields.dominantHand,
            court_preference: fields.courtPreference,
          });
          if (error && !missingRelation(error) && !missingOptionalSchema(error)) {
            update((current) => ({ ...current, minePrivate: fields }));
            return;
          }
          if (!error) {
            try {
              await reloadRemote(meId);
            } catch {
              update((current) => ({ ...current, minePrivate: fields }));
            }
            return;
          }
          update((current) => ({ ...current, minePrivate: fields }));
        } catch {
          update((current) => ({ ...current, minePrivate: fields }));
        }
        return;
      }
      update((current) => ({ ...current, minePrivate: fields }));
    },
    setFavorite: async (pointId) => {
      if (!meId) return;
      if (remoteMode) {
        const supabase = browserSupabase();
        const { error } = await supabase!.from("profiles").update({ favorite_point_id: pointId }).eq("user_id", meId);
        if (error && !missingRelation(error)) throw error;
        if (!error) await reloadRemote(meId);
        else update((current) => ({ ...current, favoritePointId: pointId }));
        return;
      }
      update((current) => ({ ...current, favoritePointId: pointId }));
    },
    sendRequest: async (apelido) => {
      const target = state.profiles.find((profile) => profile.apelido === apelido);
      if (!target || !meId) return "missing";
      if (target.id === meId) return "self";
      const existing = state.friends.find(
        (row) =>
          (row.fromId === meId && row.toId === target.id) || (row.toId === meId && row.fromId === target.id),
      );
      if (existing?.status === "accepted") return "already";
      if (existing?.status === "pending") return "sent";
      if (remoteMode) {
        const supabase = browserSupabase();
        const { error } = await supabase!.from("friendships").insert({ from_id: meId, to_id: target.id });
        if (error) throw error;
        await reloadRemote(meId);
        return "sent";
      }
      update((current) => ({
        ...current,
        friends: [...current.friends, { id: crypto.randomUUID(), fromId: meId, toId: target.id, status: "pending" }],
      }));
      return "sent";
    },
    accept: async (id) => {
      if (remoteMode) {
        const supabase = browserSupabase();
        await supabase!.from("friendships").update({ status: "accepted" }).eq("id", id);
        if (meId) await reloadRemote(meId);
        return;
      }
      update((current) => ({
        ...current,
        friends: current.friends.map((row) => (row.id === id ? { ...row, status: "accepted" } : row)),
      }));
    },
    decline: async (id) => {
      if (remoteMode) {
        const supabase = browserSupabase();
        await supabase!.from("friendships").delete().eq("id", id);
        if (meId) await reloadRemote(meId);
        return;
      }
      update((current) => ({ ...current, friends: current.friends.filter((row) => row.id !== id) }));
    },
    registerMatch: async (match) => {
      if (!meId) return null;
      const problem = setError(match.sets, match.format);
      if (problem) return null;
      if (!playConfig.scoreWithNonFriends) {
        const ids = [...match.us, ...match.them].filter((id) => id !== meId);
        const accepted = state.friends.filter((row) => row.status === "accepted");
        const friendIds = new Set(accepted.flatMap((row) => [row.fromId, row.toId]));
        if (ids.some((id) => !friendIds.has(id))) return null;
      }
      if (remoteMode) {
        const supabase = browserSupabase();
        const { data, error } = await supabase!.rpc("register_match", {
          p_point: match.pointId,
          p_format: match.format,
          p_us: match.us,
          p_them: match.them,
          p_sets: match.sets,
        });
        if (error) throw error;
        await reloadRemote(meId);
        return String(data);
      }
      const id = crypto.randomUUID();
      const createdAt = new Date().toISOString();
      update((current) => ({
        ...current,
        matches: [
          ...current.matches,
          {
            ...match,
            id,
            recordedBy: meId,
            status: "pending",
            createdAt,
            expiresAt: new Date(Date.now() + playConfig.scoreExpiryHours * 60 * 60 * 1000).toISOString(),
            confirmedBy: null,
          },
        ],
      }));
      return id;
    },
    confirmMatch: async (id) => {
      const match = state.matches.find((item) => item.id === id);
      if (!match || match.status !== "pending" || new Date(match.expiresAt).getTime() < Date.now()) return;
      if (remoteMode) {
        const supabase = browserSupabase();
        const { error } = await supabase!.rpc("confirm_match", { p_match: id });
        if (error) throw error;
        if (meId) await reloadRemote(meId);
        return;
      }
      update((current) => {
        const setsUs = match.sets.filter((set) => set.us > set.them).length;
        const setsThem = match.sets.length - setsUs;
        const winners = setsUs >= setsThem ? match.us : match.them;
        const players = [...match.us, ...match.them];
        const xp = [...current.xp];
        const celebrations = [...current.celebrations];
        for (const playerId of players) {
          const before = levelForXp(sumXp(xp, playerId)).current.n;
          xp.push({
            id: crypto.randomUUID(),
            playerId,
            amount: addXp(0, pointsFor("score")),
            reason: "score",
            pointId: match.pointId,
            sourceId: id,
            createdAt: new Date().toISOString(),
          });
          if (winners.includes(playerId)) {
            xp.push({
              id: crypto.randomUUID(),
              playerId,
              amount: addXp(0, pointsFor("win")),
              reason: "win",
              pointId: match.pointId,
              sourceId: `${id}:win`,
              createdAt: new Date().toISOString(),
            });
          }
          const after = levelForXp(sumXp(xp, playerId)).current;
          if (playerId === meId && after.n > before) {
            celebrations.push({ kind: "level", level: after.n, from: levelForXp(sumXp(current.xp, meId)).current.name });
          }
        }
        return {
          ...current,
          xp,
          celebrations,
          matches: current.matches.map((item) =>
            item.id === id ? { ...item, status: "confirmed", confirmedBy: meId } : item,
          ),
        };
      });
    },
    correctMatch: async (id, sets) => {
      if (remoteMode) {
        const supabase = browserSupabase();
        const { error } = await supabase!.rpc("correct_match", { p_match: id, p_sets: sets });
        if (error && meId) {
          await reloadRemote(meId);
        }
        if (error) throw error;
        if (meId) await reloadRemote(meId);
        return;
      }
      update((current) => ({
        ...current,
        matches: current.matches.map((item) => (item.id === id && item.status === "pending" ? { ...item, sets } : item)),
      }));
    },
    saveSkills: (skills, estilo) => {
      if (!meId) return;
      if (remoteMode) {
        const supabase = browserSupabase();
        void supabase!
          .from("self_assessments")
          .upsert({
            user_id: meId,
            saque: skills.saque,
            defesa: skills.defesa,
            rede: skills.rede,
            resistencia: skills.resistencia,
            estilo,
          })
          .then(() => reloadRemote(meId));
        return;
      }
      update((current) => ({
        ...current,
        assessments: [
          ...current.assessments.filter((row) => row.playerId !== meId),
          { playerId: meId, skills, estilo },
        ],
      }));
    },
    noteCheckIn: ({ pointId, at, verdict }) => {
      if (!meId) return;
      if (remoteMode) {
        void reloadRemote(meId);
        return;
      }
      const day = at.slice(0, 10);
      const sourceId = `checkin:${meId}:${pointId}:${day}`;
      if (resolveState(stored).xp.some((row) => row.sourceId === sourceId)) return;
      update((current) => {
        if (current.xp.some((row) => row.sourceId === sourceId)) return current;
        const before = levelForXp(sumXp(current.xp, meId)).current;
        const xp = [
          ...current.xp,
          {
            id: crypto.randomUUID(),
            playerId: meId,
            amount: addXp(0, pointsFor("check_in")),
            reason: "check_in" as const,
            pointId,
            sourceId,
            createdAt: at,
          },
        ];
        const celebrations = [...current.celebrations];
        const after = levelForXp(sumXp(xp, meId)).current;
        if (after.n > before.n) celebrations.push({ kind: "level", level: after.n, from: before.name });
        const earned = unlockedAchievements({
          checkIns: xp
            .filter((row) => row.playerId === meId && row.reason === "check_in")
            .map((row) => ({ pointId: row.pointId || "", at: row.createdAt, verdict })),
          confirmedMatches: current.matches.filter((match) => match.status === "confirmed" && [...match.us, ...match.them].includes(meId)).length,
          wins: 0,
          chemistryAtLeast80: false,
          confirmedWithoutContest: current.matches.filter((match) => match.status === "confirmed").length,
          contested: current.matches.filter((match) => match.status === "contested").length,
        });
        const unlocked = [...current.unlocked];
        for (const achievementId of earned) {
          if (unlocked.some((row) => row.playerId === meId && row.achievementId === achievementId)) continue;
          unlocked.push({ playerId: meId, achievementId });
          xp.push({
            id: crypto.randomUUID(),
            playerId: meId,
            amount: addXp(0, pointsFor("achievement")),
            reason: "achievement",
            pointId: null,
            sourceId: `ach:${achievementId}`,
            createdAt: at,
          });
          celebrations.push({ kind: "achievement", id: achievementId });
        }
        return {
          ...current,
          xp,
          celebrations,
          unlocked,
          recentCheckIns: [
            ...current.recentCheckIns,
            { id: sourceId, playerId: meId, pointId, createdAt: at, verdict },
          ],
        };
      });
    },
    sendDuoInvite: async (toId) => {
      if (!meId) return;
      const expires = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
      if (remoteMode) {
        const supabase = browserSupabase();
        const { error } = await supabase!.from("duo_invites").insert({ from_id: meId, to_id: toId, expires_at: expires });
        if (error && !missingRelation(error)) throw error;
        if (!error) await reloadRemote(meId);
        else {
          update((current) => ({
            ...current,
            duoInvites: [...current.duoInvites, { id: crypto.randomUUID(), from_id: meId, to_id: toId, status: "pending", expires_at: expires }],
          }));
        }
        return;
      }
      update((current) => ({
        ...current,
        duoInvites: [...current.duoInvites, { id: crypto.randomUUID(), from_id: meId, to_id: toId, status: "pending", expires_at: expires }],
      }));
    },
    respondDuoInvite: async (id, status) => {
      if (remoteMode) {
        const supabase = browserSupabase();
        const { error } = await supabase!.from("duo_invites").update({ status }).eq("id", id);
        if (error && !missingRelation(error)) throw error;
        if (!error && meId) await reloadRemote(meId);
        else {
          update((current) => ({
            ...current,
            duoInvites: current.duoInvites.map((row) => (row.id === id ? { ...row, status } : row)),
          }));
        }
        return;
      }
      update((current) => ({
        ...current,
        duoInvites: current.duoInvites.map((row) => (row.id === id ? { ...row, status } : row)),
      }));
    },
    dismissCelebrations: () => update((current) => ({ ...current, celebrations: [] })),
  };

  return <GameContext.Provider value={api}>{children}</GameContext.Provider>;
}

export function ProfileGate({ children }: { children: ReactNode }) {
  const session = usePlaySession();
  const game = useGame();
  const pathname = usePathname();
  const router = useRouter();
  const mine = game.meId ? profileById(game.state, game.meId) : undefined;

  useEffect(() => {
    if (!session.ready || !game.ready || !session.session || mine) return;
    if (
      pathname.startsWith("/primeiro-acesso") ||
      pathname.startsWith("/entrar") ||
      pathname.startsWith("/termos") ||
      pathname.startsWith("/privacidade") ||
      pathname.startsWith("/configuracoes")
    ) {
      return;
    }
    router.replace("/primeiro-acesso");
  }, [game.ready, mine, pathname, router, session.ready, session.session]);

  return children;
}
