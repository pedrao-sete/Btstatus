import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { groupRecentPlays, groupTodayCheckIns } from "./feed";
import { chooseFeedData, ENABLE_FEED_DEMO_DATA, FEED_DEMO_LABEL, feedDemoData } from "./feed-demo";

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
    assert.ok(groups[0]?.people.every((person) => Boolean(person.at)));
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

describe("feed demo data", () => {
  it("uses only the four example names and stays labeled as a test", () => {
    const demo = feedDemoData(now);
    const names = new Set(demo.profiles.map((profile) => profile.name));
    assert.deepEqual([...names].sort(), ["Jujuba", "Nicão", "Pedrão", "Vitão"]);
    assert.equal(FEED_DEMO_LABEL, "Dados de exemplo");
    const groups = groupTodayCheckIns(demo.checkIns, demo.profiles, now);
    assert.equal(groups.find((group) => group.pointId === "point-do-italiano")?.count, 5);
    assert.equal(groups.find((group) => group.pointId === "point-do-lelis")?.count, 3);
    assert.equal(groups.find((group) => group.pointId === "arena-santista")?.count, 2);
    assert.ok(groups.every((group) => group.people.every((person) => names.has(person.name))));
    const plays = groupRecentPlays(demo.matches, demo.profiles, now);
    assert.ok(plays.length >= 3);
    assert.ok(plays.every((play) => names.has(play.name)));
    const arena = plays.find((play) => play.pointId === "arena-santista");
    assert.match(arena?.text ?? "", /na Arena Santista/);
    assert.doesNotMatch(arena?.text ?? "", /no Arena/);
  });

  it("keeps real rows and drops the example set when real activity exists", () => {
    const real = {
      profiles,
      checkIns: [{ id: "c1", playerId: "ana", pointId: "point-do-lelis", createdAt: "2026-12-19T15:00:00.000Z" }],
      matches: [],
    };
    const chosen = chooseFeedData(real, now, true);
    assert.equal(chosen.demo, false);
    assert.equal(chosen.checkIns[0]?.playerId, "ana");
    const empty = chooseFeedData({ profiles: [], checkIns: [], matches: [] }, now, true);
    assert.equal(empty.demo, true);
    const off = chooseFeedData({ profiles: [], checkIns: [], matches: [] }, now, false);
    assert.equal(off.demo, false);
    assert.equal(off.checkIns.length, 0);
    assert.equal(ENABLE_FEED_DEMO_DATA, false);
    const byDefault = chooseFeedData({ profiles: [], checkIns: [], matches: [] }, now);
    assert.equal(byDefault.demo, false);
    assert.equal(byDefault.checkIns.length, 0);
  });
});
