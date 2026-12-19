import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emptySocialState } from "./social-remote";
import { buildFeed } from "./feed";

describe("social feed", () => {
  it("stays empty when nobody is signed in or there are no friends", () => {
    const state = emptySocialState();
    assert.deepEqual(buildFeed(state, null), []);
    assert.deepEqual(buildFeed(state, "me"), []);
  });

  it("shows a friend's real check-in and highlights the favorite point", () => {
    const state = emptySocialState();
    state.profiles = [
      { id: "me", apelido: "eu", name: "Eu", doll: "rafa" },
      { id: "ana", apelido: "ana", name: "Ana", doll: "lu" },
    ];
    state.friends = [{ id: "f1", fromId: "me", toId: "ana", status: "accepted" }];
    state.favoritePointId = "point-do-italiano";
    state.recentCheckIns = [
      {
        id: "c1",
        playerId: "ana",
        pointId: "point-do-italiano",
        createdAt: "2026-12-19T18:00:00.000Z",
        verdict: "bom",
      },
    ];
    const feed = buildFeed(state, "me");
    assert.equal(feed.length, 1);
    assert.equal(feed[0]?.highlight, true);
    assert.match(feed[0]?.text ?? "", /point favorito/);
    assert.match(feed[0]?.text ?? "", /Point do Italiano/);
  });
});
