const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailLooksComplete(value: string): boolean {
  return EMAIL.test(value.trim());
}

export function magicLinkState(
  sentAtMs: number,
  nowMs: number,
  ttlMs: number,
): "valid" | "expired" {
  if (nowMs - sentAtMs > ttlMs) return "expired";
  return "valid";
}

/**
 * Local auth exists only for development. Production builds never enable it,
 * even if the flag is set.
 */
export function devAuthEnabled(env: { nodeEnv?: string; flag?: string }): boolean {
  if (env.nodeEnv === "production") return false;
  return env.flag === "1";
}

export function supabaseConfigured(env: { url?: string; anonKey?: string }): boolean {
  return Boolean(env.url && env.anonKey);
}

export type AuthMode = "supabase" | "local" | "unconfigured";

export function resolveAuthMode(env: {
  nodeEnv?: string;
  devFlag?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}): AuthMode {
  if (supabaseConfigured({ url: env.supabaseUrl, anonKey: env.supabaseAnonKey })) return "supabase";
  if (devAuthEnabled({ nodeEnv: env.nodeEnv, flag: env.devFlag })) return "local";
  return "unconfigured";
}
