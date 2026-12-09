import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countCheckInsToday, countIntentsAt, goingLabel } from "./presence";

const now = "2026-12-05T18:00:00.000Z"; // 15:00 in Sao Paulo

describe("intent and check-in counts", () => {
  it("counts distinct players at a point today and ignores other days", () => {
    const count = countCheckInsToday(
      [
        { id: "1", pointId: "a", playerId: "u1", createdAt: "2026-12-05T15:00:00.000Z" },
        { id: "2", pointId: "a", playerId: "u1", createdAt: "2026-12-05T16:00:00.000Z" },
        { id: "3", pointId: "a", playerId: "u2", createdAt: "2026-12-05T16:10:00.000Z" },
        { id: "4", pointId: "b", playerId: "u3", createdAt: "2026-12-05T16:10:00.000Z" },
        { id: "5", pointId: "a", playerId: "u4", createdAt: "2026-12-04T16:10:00.000Z" },
      ],
      "a",
      now,
    );
    assert.equal(count, 2);
  });

  it("counts intents for the same point, local day and hour", () => {
    const slot = "2026-12-05T20:00:00.000Z"; // 17:00 Sao Paulo
    const count = countIntentsAt(
      [
        { id: "1", pointId: "arena", playerId: "u1", startsAt: slot },
        { id: "2", pointId: "arena", playerId: "u2", startsAt: slot },
        { id: "3", pointId: "arena", playerId: "u2", startsAt: slot },
        { id: "4", pointId: "arena", playerId: "u3", startsAt: "2026-12-05T21:00:00.000Z" },
        { id: "5", pointId: "other", playerId: "u4", startsAt: slot },
      ],
      "arena",
      slot,
    );
    assert.equal(count, 2);
    assert.equal(goingLabel(0), "0 vão");
    assert.equal(goingLabel(1), "1 vai");
    assert.equal(goingLabel(2), "2 vão");
  });

  it("is zero when nobody has a record", () => {
    assert.equal(countCheckInsToday([], "a", now), 0);
    assert.equal(countIntentsAt([], "a", now), 0);
  });
});
