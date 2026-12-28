import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { distanceMeters, farScreenShowsTooFar, formatCheckInDistance, formatDistance, offsetNorth, withinCheckInRadius } from "./geo";
import { playConfig } from "./play-config";

const santista = { latitude: -23.959173, longitude: -46.31749 };

describe("check-in radius", () => {
  it("accepts a player inside the default 200 m", () => {
    const here = offsetNorth(santista, 37);
    const meters = distanceMeters(here, santista);
    assert.ok(meters > 30 && meters < 50);
    assert.equal(withinCheckInRadius(meters), true);
    assert.equal(formatDistance(meters), "37 m");
  });

  it("refuses a player outside the radius and formats kilometers with a comma", () => {
    const here = offsetNorth(santista, 1500);
    const meters = distanceMeters(here, santista);
    assert.ok(meters > 1400 && meters < 1600);
    assert.equal(withinCheckInRadius(meters, playConfig.checkInRadiusMeters), false);
    assert.equal(formatDistance(1500), "1,5 km");
  });

  it("treats the radius itself as inside", () => {
    assert.equal(withinCheckInRadius(200, 200), true);
    assert.equal(withinCheckInRadius(201, 200), false);
  });

  it("does not call a player too far when the measured distance is inside the radius", () => {
    assert.equal(farScreenShowsTooFar(37), false);
    assert.equal(farScreenShowsTooFar(200), false);
    assert.equal(farScreenShowsTooFar(241), true);
    assert.equal(farScreenShowsTooFar(null), false);
    assert.equal(formatCheckInDistance(200.4), "200,4 m");
    assert.equal(formatCheckInDistance(241), "241 m");
  });
});
