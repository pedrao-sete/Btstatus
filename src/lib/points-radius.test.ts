import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { POINTS } from "./points";
import {
  DEFAULT_RADIUS_KM,
  SANTOS_ORLA,
  applyCityFilter,
  applyKindFilter,
  expandCtaLabel,
  filterRankedByRadius,
  nextRadius,
  nextRadiusWithPoints,
  rankPoints,
  showingLabel,
  withinRadius,
} from "./points-radius";

describe("points radius filter", () => {
  it("starts at 10 km and walks the easy steps up to the whole coast", () => {
    assert.equal(DEFAULT_RADIUS_KM, 10);
    assert.equal(nextRadius(5), 10);
    assert.equal(nextRadius(10), 25);
    assert.equal(nextRadius(25), 50);
    assert.equal(nextRadius(50), "todos");
    assert.equal(nextRadius("todos"), "todos");
  });

  it("ranks Santos points first from the Gonzaga orla and keeps the 10 km default local", () => {
    const ranked = rankPoints(POINTS, SANTOS_ORLA);
    assert.equal(ranked[0]?.point.city, "Santos");
    assert.ok(ranked[0]!.meters < ranked[ranked.length - 1]!.meters);
    const nearby = filterRankedByRadius(ranked, 10);
    assert.ok(nearby.length > 0);
    assert.ok(nearby.length < POINTS.length);
    assert.ok(nearby.every((item) => item.meters <= 10_000));
    assert.equal(filterRankedByRadius(ranked, "todos").length, POINTS.length);
    assert.equal(showingLabel(nearby.length, POINTS.length), `Mostrando ${nearby.length} de ${POINTS.length} points`);
  });

  it("treats the radius edge as inside and skips empty steps when expanding", () => {
    assert.equal(withinRadius(10_000, 10), true);
    assert.equal(withinRadius(10_001, 10), false);
    const ranked = rankPoints(POINTS, SANTOS_ORLA);
    assert.equal(nextRadiusWithPoints(ranked, 10), 25);
    const far = rankPoints(POINTS, { latitude: -23.55, longitude: -46.63 });
    assert.equal(filterRankedByRadius(far, 10).length, 0);
    assert.equal(nextRadiusWithPoints(far, 10), "todos");
    assert.equal(expandCtaLabel("todos", true), "Ver toda a Baixada");
    assert.equal(expandCtaLabel(25, false), "Mostrar mais points (aumentar para 25 km)");
  });

  it("keeps a distant city visible when the city chip is on", () => {
    const peruibe = applyCityFilter(applyKindFilter(POINTS, "todos"), "Peruíbe");
    assert.ok(peruibe.length > 0);
    const ranked = rankPoints(peruibe, SANTOS_ORLA);
    assert.equal(filterRankedByRadius(ranked, "todos").length, peruibe.length);
    assert.equal(filterRankedByRadius(ranked, 10).length, 0);
  });
});
