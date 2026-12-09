"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { devAuthEnabled } from "@/lib/auth-mode";
import {
  buildDemoWorld,
  type DemoVariant,
  type DollId,
  type SocialMatch,
  type SocialState,
  profileById,
} from "@/lib/demo-world";
import { addXp, levelForXp, pointsFor, setError, sumXp, unlockedAchievements, type Skill, type SkillLevel } from "@/lib/game";
import { playConfig } from "@/lib/play-config";
import { usePlaySession } from "@/components/play-session";
import { browserSupabase } from "@/lib/supabase-browser";

const KEY = "bpp-social-v1";

type Stored = { useDemo?: boolean; variant?: DemoVariant; state?: SocialState };

const empty = (): SocialState => ({
  profiles: [],
  friends: [],
  matches: [],
  xp: [],
  assessments: [],
  presence: [],
  unlocked: [],
  celebrations: [],
});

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

function resolveState(stored: Stored): SocialState {
  if (stored.useDemo) {
    if (!devOn()) return empty();
    return buildDemoWorld(new Date(), stored.variant ?? "full");
  }
  return stored.state ?? empty();
}

type GameApi = {
  ready: boolean;
  dev: boolean;
  meId: string | null;
  state: SocialState;
  nickFree: (apelido: string) => boolean;
  saveProfile: (apelido: string, doll: DollId) => Promise<void>;
  sendRequest: (apelido: string) => Promise<"sent" | "missing" | "already" | "self">;
  accept: (id: string) => Promise<void>;
  decline: (id: string) => Promise<void>;
  registerMatch: (match: Omit<SocialMatch, "id" | "createdAt" | "expiresAt" | "status" | "confirmedBy" | "recordedBy">) => Promise<string | null>;
  confirmMatch: (id: string) => Promise<void>;
  saveSkills: (skills: Record<Skill, SkillLevel>, estilo: string) => void;
  noteCheckIn: (input: { pointId: string; at: string; verdict: "otimo" | "bom" | "arriscado" | "nao_recomendado" | null }) => void;
  dismissCelebrations: () => void;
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
  const [ready, setReady] = useState(false);
  const dev = devOn();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStored(readStored());
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const state = useMemo(() => resolveState(stored), [stored]);
  const meId = session.session?.id ?? null;

  function write(next: Stored) {
    setStored(next);
    if (typeof window !== "undefined") window.localStorage.setItem(KEY, JSON.stringify(next));
  }

  function update(mutator: (current: SocialState) => SocialState) {
    const base = materialize(stored);
    write({ state: mutator(base.state) });
  }

  const api: GameApi = {
    ready,
    dev,
    meId,
    state,
    nickFree: (apelido) => !state.profiles.some((profile) => profile.apelido === apelido && profile.id !== meId),
    saveProfile: async (apelido, doll) => {
      if (!meId) return;
      if (session.mode === "supabase") {
        const supabase = browserSupabase();
        const { error } = await supabase!.from("profiles").upsert({ user_id: meId, apelido, doll });
        if (error) throw error;
      }
      update((current) => {
        const profile = { id: meId, apelido, name: apelido, doll };
        const profiles = current.profiles.some((item) => item.id === meId)
          ? current.profiles.map((item) => (item.id === meId ? { ...item, ...profile, name: item.name || apelido } : item))
          : [...current.profiles, profile];
        return { ...current, profiles };
      });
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
      if (session.mode === "supabase") {
        const supabase = browserSupabase();
        const { error } = await supabase!.from("friendships").insert({ from_id: meId, to_id: target.id });
        if (error) throw error;
      }
      update((current) => ({
        ...current,
        friends: [...current.friends, { id: crypto.randomUUID(), fromId: meId, toId: target.id, status: "pending" }],
      }));
      return "sent";
    },
    accept: async (id) => {
      if (session.mode === "supabase") {
        const supabase = browserSupabase();
        await supabase!.from("friendships").update({ status: "accepted" }).eq("id", id);
      }
      update((current) => ({
        ...current,
        friends: current.friends.map((row) => (row.id === id ? { ...row, status: "accepted" } : row)),
      }));
    },
    decline: async (id) => {
      if (session.mode === "supabase") {
        const supabase = browserSupabase();
        await supabase!.from("friendships").delete().eq("id", id);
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
      if (session.mode === "supabase") {
        const supabase = browserSupabase();
        const { data, error } = await supabase!.rpc("register_match", {
          p_point: match.pointId,
          p_format: match.format,
          p_us: match.us,
          p_them: match.them,
          p_sets: match.sets,
        });
        if (error) throw error;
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
      if (session.mode === "supabase") {
        const supabase = browserSupabase();
        const { error } = await supabase!.rpc("confirm_match", { p_match: id });
        if (error) throw error;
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
    saveSkills: (skills, estilo) => {
      if (!meId) return;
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
        for (const achievementId of earned) {
          if (current.unlocked.some((row) => row.playerId === meId && row.achievementId === achievementId)) continue;
          current.unlocked.push({ playerId: meId, achievementId });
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
        return { ...current, xp, celebrations, unlocked: current.unlocked };
      });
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
      pathname.startsWith("/privacidade")
    ) {
      return;
    }
    router.replace("/primeiro-acesso");
  }, [game.ready, mine, pathname, router, session.ready, session.session]);

  return children;
}
