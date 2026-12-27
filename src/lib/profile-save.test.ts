import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  SESSION_EXPIRED_MESSAGE,
  missingOptionalSchema,
  profileSaveMessage,
  withSavedProfile,
} from "./profile-save";

describe("profile save errors", () => {
  it("treats a missing optional column as a schema gap", () => {
    assert.equal(missingOptionalSchema({ code: "PGRST204", message: "Could not find the 'favorite_point_id' column" }), true);
    assert.equal(missingOptionalSchema({ code: "42703", message: "column profiles.favorite_point_id does not exist" }), true);
    assert.equal(missingOptionalSchema({ code: "42501", message: "permission denied" }), false);
  });

  it("explains an expired session, a taken nickname, and a raw Supabase error", () => {
    assert.equal(profileSaveMessage({ message: SESSION_EXPIRED_MESSAGE }), SESSION_EXPIRED_MESSAGE);
    assert.equal(profileSaveMessage({ code: "PGRST301", message: "JWT expired" }), SESSION_EXPIRED_MESSAGE);
    assert.match(profileSaveMessage({ code: "23505", message: "duplicate key value" }), /apelido já está em uso/);
    assert.match(profileSaveMessage({ code: "42501", message: "permission denied" }), /42501: permission denied/);
  });

  it("puts the saved profile into local state immediately", () => {
    const next = withSavedProfile([{ id: "u2", apelido: "bia", name: "bia", doll: "lu" }], {
      id: "u1",
      apelido: "pedrao7",
      name: "pedrao7",
      doll: "rafa",
    });
    assert.equal(next.some((profile) => profile.id === "u1" && profile.apelido === "pedrao7"), true);
  });
});
