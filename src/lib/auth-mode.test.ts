import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { devAuthEnabled, emailLooksComplete, magicLinkState, resolveAuthMode } from "./auth-mode";
import { playConfig } from "./play-config";

describe("auth state", () => {
  it("rejects an incomplete email and accepts a normal one", () => {
    assert.equal(emailLooksComplete("foo"), false);
    assert.equal(emailLooksComplete("nome@"), false);
    assert.equal(emailLooksComplete("nome@email.com"), true);
  });

  it("expires a magic link after the configured lifetime", () => {
    const sent = 1_000_000;
    assert.equal(magicLinkState(sent, sent + playConfig.magicLinkTtlMs, playConfig.magicLinkTtlMs), "valid");
    assert.equal(magicLinkState(sent, sent + playConfig.magicLinkTtlMs + 1, playConfig.magicLinkTtlMs), "expired");
  });

  it("keeps local mode off in production even when the flag is set", () => {
    assert.equal(devAuthEnabled({ nodeEnv: "production", flag: "1" }), false);
    assert.equal(devAuthEnabled({ nodeEnv: "development", flag: "1" }), true);
    assert.equal(devAuthEnabled({ nodeEnv: "development", flag: "0" }), false);
    assert.equal(
      resolveAuthMode({ nodeEnv: "production", devFlag: "1" }),
      "unconfigured",
    );
    assert.equal(
      resolveAuthMode({
        nodeEnv: "production",
        devFlag: "1",
        supabaseUrl: "https://example.supabase.co",
        supabaseAnonKey: "anon",
      }),
      "supabase",
    );
    assert.equal(resolveAuthMode({ nodeEnv: "development", devFlag: "1" }), "local");
  });
});
