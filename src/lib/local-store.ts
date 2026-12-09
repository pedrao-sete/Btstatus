import { playConfig } from "./play-config";
import type { CheckInRecord, IntentRecord } from "./presence";

const KEY = "bpp-dev-auth-v1";
const EVENT = "bpp-dev-auth";

export type LocalSession = {
  id: string;
  email: string;
  provider: "google" | "email";
};

export type StoredIntent = IntentRecord & { notify: boolean };

export type LocalDb = {
  session: LocalSession | null;
  pending: { email: string; token: string; sentAt: number } | null;
  checkIns: CheckInRecord[];
  intents: StoredIntent[];
};

const empty = (): LocalDb => ({ session: null, pending: null, checkIns: [], intents: [] });

function read(): LocalDb {
  if (typeof window === "undefined") return empty();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as LocalDb;
    return {
      session: parsed.session ?? null,
      pending: parsed.pending ?? null,
      checkIns: parsed.checkIns ?? [],
      intents: parsed.intents ?? [],
    };
  } catch {
    return empty();
  }
}

function write(next: LocalDb) {
  window.localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

export function readLocalDb(): LocalDb {
  return read();
}

export function subscribeLocalDb(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

export function localSignInGoogle(): LocalSession {
  const session: LocalSession = {
    id: "local-dev",
    email: "dev@local",
    provider: "google",
  };
  write({ ...read(), session });
  return session;
}

export function localSendMagicLink(email: string): { token: string; sentAt: number } {
  const pending = { email, token: crypto.randomUUID(), sentAt: Date.now() };
  write({ ...read(), pending });
  return pending;
}

export function localCompleteMagicLink(token: string, now = Date.now()): "ok" | "expired" | "other-device" {
  const db = read();
  if (!db.pending || db.pending.token !== token) return "other-device";
  if (now - db.pending.sentAt > playConfig.magicLinkTtlMs) return "expired";
  const session: LocalSession = {
    id: "local-dev",
    email: db.pending.email,
    provider: "email",
  };
  write({ ...db, session, pending: null });
  return "ok";
}

export function localSignOut() {
  write({ ...read(), session: null });
}

export function localAddCheckIn(row: CheckInRecord) {
  const db = read();
  write({ ...db, checkIns: [...db.checkIns, row] });
}

export function localAddIntent(row: StoredIntent) {
  const db = read();
  write({ ...db, intents: [...db.intents, row] });
}

export function localRemoveIntent(id: string) {
  const db = read();
  write({ ...db, intents: db.intents.filter((row) => row.id !== id) });
}

export function localSetIntentNotify(id: string, notify: boolean) {
  const db = read();
  write({
    ...db,
    intents: db.intents.map((row) => (row.id === id ? { ...row, notify } : row)),
  });
}
