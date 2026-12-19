import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { communityFromSamples, publicProfileSafe } from "./community";
import { regionFromGps } from "./region";
import { POINTS } from "./points";

describe("community aggregates", () => {
  it("hides averages until the sample is large enough", () => {
    const small = communityFromSamples({ ages: [20, 30, 40, 50], regions: ["Boqueirão", "Boqueirão"] });
    assert.equal(small.averageAge, null);
    assert.equal(small.topRegion, null);
    const ready = communityFromSamples({
      ages: [20, 30, 40, 50, 60],
      regions: ["Boqueirão", "Boqueirão", "Boqueirão", "Boqueirão", "Boqueirão"],
    });
    assert.equal(ready.averageAge, 40);
    assert.equal(ready.topRegion, "Boqueirão");
  });

  it("does not treat birth date or gender as public profile fields", () => {
    assert.equal(publicProfileSafe({ user_id: "u1", apelido: "ana", doll: "lu" }), true);
    assert.equal(publicProfileSafe({ user_id: "u1", birth_date: "2000-01-01" }), false);
    assert.equal(publicProfileSafe({ user_id: "u1", gender: "mulher" }), false);
  });

  it("derives the region from the nearest registered point", () => {
    const italiano = POINTS.find((point) => point.id === "point-do-italiano");
    assert.ok(italiano);
    assert.equal(regionFromGps(italiano.latitude, italiano.longitude), "Boqueirão");
  });
});
