import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BAND_LABEL } from "./band";
import { verdictRules } from "./verdict-rules";

describe("band labels", () => {
  it("uses the masculine pro wording without touching the cutoffs", () => {
    assert.equal(BAND_LABEL.otimo, "ótimo pro play");
    assert.equal(BAND_LABEL.bom, "bom pro play");
    assert.equal(BAND_LABEL.arriscado, "arriscado");
    assert.equal(BAND_LABEL.nao_recomendado, "não recomendado");
    assert.equal(verdictRules.windKmh.otimoMax, 12);
    assert.equal(verdictRules.rainMmPerHour.naoMin, 1);
    assert.equal(verdictRules.tempC.naoMin, 38);
    assert.equal(verdictRules.cloudCoverPercent.otimoMax, 40);
  });
});
