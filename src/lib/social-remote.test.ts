import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { missingRelation, socialStateFromRows } from "./social-remote";
import { correctionDraft } from "./score-draft";
import { spreadPins } from "./pin-spread";
import { achievementProgress, unlockedAchievements } from "./game";
import { POINTS } from "./points";

describe("supabase social rows", () => {
  it("maps profiles, friendships, scores, and xp from table rows", () => {
    const state = socialStateFromRows({
      profiles: [{ user_id: "u1", apelido: "ana.bt", doll: "lu" }],
      friendships: [{ id: "f1", from_id: "u1", to_id: "u2", status: "accepted" }],
      matches: [
        {
          id: "m1",
          point_id: "arena-santista",
          format: "one",
          us_ids: ["u1", "u2"],
          them_ids: ["u3", "u4"],
          recorded_by: "u1",
          status: "pending",
          created_at: "2026-12-19T18:00:00.000Z",
          expires_at: "2026-12-21T18:00:00.000Z",
          confirmed_by: null,
        },
      ],
      sets: [{ match_id: "m1", set_index: 0, us_games: 6, them_games: 4 }],
      xp: [
        {
          id: "x1",
          user_id: "u1",
          amount: 10,
          reason: "check_in",
          point_id: "arena-santista",
          source_id: "c1",
          created_at: "2026-12-19T18:00:00.000Z",
        },
      ],
      achievements: [{ user_id: "u1", achievement_id: "primeiro-check-in" }],
      assessments: [],
    });
    assert.equal(state.profiles[0]?.apelido, "ana.bt");
    assert.equal(state.profiles[0]?.avatar, "lu");
    assert.equal(state.friends[0]?.status, "accepted");
    assert.deepEqual(state.matches[0]?.sets, [{ us: 6, them: 4 }]);
    assert.equal(state.xp[0]?.amount, 10);
    assert.equal(state.unlocked[0]?.achievementId, "primeiro-check-in");
  });

  it("reads a modular avatar stored in profiles.doll", () => {
    const encoded = "m1.h.2.2.0.1.1.1.2.2.1.0.2.0";
    const state = socialStateFromRows({
      profiles: [{ user_id: "u1", apelido: "ana.bt", doll: encoded }],
      friendships: [],
      matches: [],
      sets: [],
      xp: [],
      achievements: [],
      assessments: [],
    });
    assert.equal(state.profiles[0]?.doll, encoded);
    assert.equal(state.profiles[0]?.avatar, encoded);
  });

  it("treats a missing table as a schema gap, not as empty success data", () => {
    assert.equal(missingRelation({ code: "PGRST205", message: "Could not find the table" }), true);
    assert.equal(missingRelation({ code: "42501", message: "permission denied" }), false);
  });
});

describe("score correction and map pins", () => {
  it("preloads the previous sets when correcting a score", () => {
    const draft = correctionDraft({
      id: "m1",
      pointId: "arena-santista",
      format: "one",
      sets: [{ us: 6, them: 4 }],
      us: ["a", "b"],
      them: ["c", "d"],
      recordedBy: "a",
      status: "pending",
      createdAt: "2026-12-19T18:00:00.000Z",
      expiresAt: "2026-12-21T18:00:00.000Z",
      confirmedBy: null,
    });
    assert.deepEqual(draft.sets, [{ us: 6, them: 4 }]);
    assert.equal(draft.pointId, "arena-santista");
  });

  it("separates two pins that share the same screen point", () => {
    const spread = spreadPins(
      [
        { id: "a", x: 100, y: 100 },
        { id: "b", x: 100, y: 100 },
      ],
      48,
    );
    const dist = Math.hypot(spread[0].x - spread[1].x, spread[0].y - spread[1].y);
    assert.ok(dist >= 47);
  });
});

describe("orla and achievement progress", () => {
  it("requires every registered point, including Arena BTS", () => {
    assert.equal(POINTS.length, 28);
    const four = POINTS.filter((point) => point.id !== "arena-bts").map((point) => ({
      pointId: point.id,
      at: "2026-12-19T15:00:00.000Z",
      verdict: "bom" as const,
    }));
    const input = {
      checkIns: four,
      confirmedMatches: 0,
      wins: 0,
      chemistryAtLeast80: false,
      confirmedWithoutContest: 0,
      contested: 0,
    };
    assert.equal(unlockedAchievements(input).includes("orla"), false);
    assert.deepEqual(achievementProgress("orla", input), { current: 27, target: 28 });
    const all = {
      ...input,
      checkIns: POINTS.map((point) => ({ pointId: point.id, at: "2026-12-19T15:00:00.000Z", verdict: "bom" as const })),
    };
    assert.equal(unlockedAchievements(all).includes("orla"), true);
    assert.deepEqual(achievementProgress("orla", all), { current: 28, target: 28 });
  });
});
