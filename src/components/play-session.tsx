"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { resolveAuthMode, type AuthMode } from "@/lib/auth-mode";
import {
  localAddCheckIn,
  localAddIntent,
  localCompleteMagicLink,
  localRemoveIntent,
  localSendMagicLink,
  localSetIntentNotify,
  localSignInGoogle,
  localSignOut,
  readLocalDb,
  subscribeLocalDb,
  type LocalSession,
} from "@/lib/local-store";
import type { CheckInRecord, IntentRecord } from "@/lib/presence";
import { browserSupabase } from "@/lib/supabase-browser";

export type PlaySession = { id: string; email: string; provider: "google" | "email" };

type IntentRow = IntentRecord & { notify: boolean };

type PlayContextValue = {
  mode: AuthMode;
  ready: boolean;
  session: PlaySession | null;
  checkIns: CheckInRecord[];
  intents: IntentRow[];
  error: string | null;
  signInLocalGoogle: () => void;
  sendMagicLink: (email: string) => Promise<void>;
  completeLocalLink: (token: string) => "ok" | "expired" | "other-device";
  signInWithGoogleCredential: (credential: string) => Promise<void>;
  signOut: () => Promise<void>;
  addCheckIn: (input: {
    pointId: string;
    latitude: number;
    longitude: number;
    verdict?: "otimo" | "bom" | "arriscado" | "nao_recomendado" | null;
    region?: string;
  }) => Promise<void>;
  addIntent: (input: { pointId: string; startsAt: string; notify: boolean }) => Promise<string>;
  setIntentNotify: (id: string, notify: boolean) => Promise<void>;
  removeIntent: (id: string) => Promise<void>;
};

const PlayContext = createContext<PlayContextValue | null>(null);

function currentMode(): AuthMode {
  return resolveAuthMode({
    nodeEnv: process.env.NODE_ENV,
    devFlag: process.env.NEXT_PUBLIC_DEV_AUTH,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
}

export function PlaySessionProvider({ children }: { children: ReactNode }) {
  const [mode] = useState(currentMode);
  const [ready, setReady] = useState(mode === "unconfigured");
  const [session, setSession] = useState<PlaySession | null>(null);
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);
  const [intents, setIntents] = useState<IntentRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode === "local") {
      const apply = () => {
        const db = readLocalDb();
        setSession(db.session);
        setCheckIns(db.checkIns);
        setIntents(db.intents);
        setReady(true);
      };
      apply();
      return subscribeLocalDb(apply);
    }
    if (mode !== "supabase") return;

    const supabase = browserSupabase();
    if (!supabase) return;
    let cancel = false;

    async function loadRows(userId: string) {
      const [checks, plans] = await Promise.all([
        supabase!.from("check_ins").select("id,user_id,point_id,created_at"),
        supabase!.from("play_intents").select("id,user_id,point_id,starts_at,notify"),
      ]);
      if (cancel) return;
      if (checks.error || plans.error) {
        setError("Não deu pra ler os check-ins.");
        return;
      }
      setCheckIns(
        (checks.data ?? []).map((row) => ({
          id: row.id,
          pointId: row.point_id,
          playerId: row.user_id,
          createdAt: row.created_at,
        })),
      );
      setIntents(
        (plans.data ?? []).map((row) => ({
          id: row.id,
          pointId: row.point_id,
          playerId: row.user_id,
          startsAt: row.starts_at,
          notify: row.notify,
        })),
      );
      void userId;
    }

    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user) {
        setSession({ id: user.id, email: user.email ?? "", provider: "email" });
        void loadRows(user.id);
      }
      setReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      const user = next?.user;
      if (!user) {
        setSession(null);
        setCheckIns([]);
        setIntents([]);
        return;
      }
      setSession({ id: user.id, email: user.email ?? "", provider: "email" });
      void loadRows(user.id);
    });

    return () => {
      cancel = true;
      sub.subscription.unsubscribe();
    };
  }, [mode]);

  const value: PlayContextValue = {
    mode,
    ready,
    session,
    checkIns,
    intents,
    error,
    signInLocalGoogle: () => {
      localSignInGoogle();
    },
    sendMagicLink: async (email) => {
      if (mode === "local") {
        localSendMagicLink(email);
        return;
      }
      const supabase = browserSupabase();
      if (!supabase) throw new Error("unconfigured");
      const { error: sendError } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/entrar/callback` },
      });
      if (sendError) throw sendError;
    },
    completeLocalLink: (token) => localCompleteMagicLink(token),
    signInWithGoogleCredential: async (credential) => {
      const supabase = browserSupabase();
      if (!supabase) throw new Error("unconfigured");
      const { error: signError } = await supabase.auth.signInWithIdToken({
        provider: "google",
        token: credential,
      });
      if (signError) throw signError;
    },
    signOut: async () => {
      if (mode === "local") {
        localSignOut();
        return;
      }
      await browserSupabase()?.auth.signOut();
    },
    addCheckIn: async (input) => {
      if (!session) throw new Error("auth");
      if (mode === "local") {
        localAddCheckIn({
          id: crypto.randomUUID(),
          pointId: input.pointId,
          playerId: session.id,
          createdAt: new Date().toISOString(),
        });
        return;
      }
      const supabase = browserSupabase();
      if (!supabase) throw new Error("unconfigured");
      const payload = {
        user_id: session.id,
        point_id: input.pointId,
        latitude: input.latitude,
        longitude: input.longitude,
        verdict: input.verdict ?? null,
        region: input.region ?? null,
      };
      const first = await supabase.from("check_ins").insert(payload);
      if (first.error) {
        const retry = await supabase.from("check_ins").insert({
          user_id: session.id,
          point_id: input.pointId,
          latitude: input.latitude,
          longitude: input.longitude,
        });
        if (retry.error) throw retry.error;
      }
      const checks = await supabase.from("check_ins").select("id,user_id,point_id,created_at");
      if (!checks.error) {
        setCheckIns(
          (checks.data ?? []).map((row) => ({
            id: row.id,
            pointId: row.point_id,
            playerId: row.user_id,
            createdAt: row.created_at,
          })),
        );
      }
    },
    addIntent: async (input) => {
      if (!session) throw new Error("auth");
      if (mode === "local") {
        const id = crypto.randomUUID();
        localAddIntent({
          id,
          pointId: input.pointId,
          playerId: session.id,
          startsAt: input.startsAt,
          notify: input.notify,
        });
        return id;
      }
      const supabase = browserSupabase();
      if (!supabase) throw new Error("unconfigured");
      const { data, error: insertError } = await supabase
        .from("play_intents")
        .insert({
          user_id: session.id,
          point_id: input.pointId,
          starts_at: input.startsAt,
          notify: input.notify,
        })
        .select("id")
        .single();
      if (insertError || !data) throw insertError ?? new Error("insert");
      return data.id as string;
    },
    setIntentNotify: async (id, notify) => {
      if (mode === "local") {
        localSetIntentNotify(id, notify);
        return;
      }
      const supabase = browserSupabase();
      if (!supabase) throw new Error("unconfigured");
      const { error: updateError } = await supabase.from("play_intents").update({ notify }).eq("id", id);
      if (updateError) throw updateError;
    },
    removeIntent: async (id) => {
      if (mode === "local") {
        localRemoveIntent(id);
        return;
      }
      const supabase = browserSupabase();
      if (!supabase) throw new Error("unconfigured");
      const { error: deleteError } = await supabase.from("play_intents").delete().eq("id", id);
      if (deleteError) throw deleteError;
    },
  };

  return <PlayContext.Provider value={value}>{children}</PlayContext.Provider>;
}

export function usePlaySession(): PlayContextValue {
  const value = useContext(PlayContext);
  if (!value) throw new Error("PlaySessionProvider missing");
  return value;
}

export type { LocalSession };
