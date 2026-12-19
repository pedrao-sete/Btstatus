import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { groupRecentPlays, groupTodayCheckIns } from "./feed";

const now = new Date("2026-12-19T18:00:00.000Z");
const profiles = [
  { id: "ana", apelido: "ana.bt", name: "ana.bt", doll: "lu" as const },
  { id: "bia", apelido: "bia.bt", name: "bia.bt", doll: "carol" as const },
];

describe("public feed", () => {
  it("groups today's real check-ins by point and keeps only public names", () => {
    const groups = groupTodayCheckIns(
      [
        { id: "c1", playerId: "ana", pointId: "point-do-lelis", createdAt: "2026-12-19T15:00:00.000Z" },
        { id: "c2", playerId: "bia", pointId: "point-do-lelis", createdAt: "2026-12-19T16:00:00.000Z" },
        { id: "c3", playerId: "ana", pointId: "point-do-italiano", createdAt: "2026-12-18T16:00:00.000Z" },
      ],
      profiles,
      now,
    );
    assert.equal(groups.length, 1);
    assert.equal(groups[0]?.pointId, "point-do-lelis");
    assert.equal(groups[0]?.count, 2);
    assert.deepEqual(
      groups[0]?.people.map((person) => person.apelido),
      ["ana.bt", "bia.bt"],
    );
    assert.equal(JSON.stringify(groups).includes("email"), false);
    assert.equal(JSON.stringify(groups).includes("birth"), false);
  });

  it("stays empty when nobody checked in today", () => {
    assert.deepEqual(groupTodayCheckIns([], profiles, now), []);
  });

  it("counts real confirmed plays without inventing people", () => {
    const plays = groupRecentPlays(
      [
        {
          id: "m1",
          pointId: "point-do-italiano",
          playerIds: ["ana", "bia"],
          createdAt: "2026-12-19T17:00:00.000Z",
        },
        {
          id: "m2",
          pointId: "point-do-italiano",
          playerIds: ["ana"],
          createdAt: "2026-12-18T17:00:00.000Z",
        },
      ],
      profiles,
      now,
    );
    const ana = plays.find((play) => play.playerId === "ana");
    assert.equal(ana?.count, 2);
    assert.match(ana?.text ?? "", /2 plays/);
    assert.match(ana?.text ?? "", /Point do Italiano/);
  });
});
