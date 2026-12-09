import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  scoreCloud,
  scoreRain,
  scoreTemperature,
  scoreWind,
  verdictForSample,
  verdictRules,
  type PlaySample,
} from "./verdict-rules";

const calm: PlaySample = {
  windKmh: 10,
  rainMmPerHour: 0,
  temperatureC: 26,
  cloudCoverPercent: 20,
};

describe("proposal thresholds", () => {
  it("keeps the owner's numbers in one config", () => {
    assert.deepEqual(verdictRules.windKmh, { otimoMax: 12, bomMax: 20, arriscadoMax: 35 });
    assert.deepEqual(verdictRules.rainMmPerHour, { otimoMax: 0, bomMax: 0.2, naoMin: 1 });
    assert.deepEqual(verdictRules.tempC, {
      bomColdMin: 18,
      otimoMin: 22,
      otimoMax: 30,
      arriscadoHotMin: 35,
      naoMin: 38,
    });
    assert.equal(verdictRules.cloudCoverPercent.otimoMax, 40);
  });
});

describe("wind", () => {
  it("bands 12, 13-20 and 21-35", () => {
    assert.equal(scoreWind(12), "otimo");
    assert.equal(scoreWind(12.1), "bom");
    assert.equal(scoreWind(13), "bom");
    assert.equal(scoreWind(20), "bom");
    assert.equal(scoreWind(21), "arriscado");
    assert.equal(scoreWind(35), "arriscado");
  });

  it("caps wind above 35 at arriscado", () => {
    assert.equal(scoreWind(35.1), "arriscado");
    assert.equal(scoreWind(50), "arriscado");
    assert.equal(verdictForSample({ ...calm, windKmh: 48 }).level, "arriscado");
    assert.deepEqual(verdictForSample({ ...calm, windKmh: 48 }).limiting, ["wind"]);
  });
});

describe("rain mm/h at the play hour", () => {
  it("treats 0, up to 0.2, under 1, and 1 or more as four bands", () => {
    assert.equal(scoreRain(0), "otimo");
    assert.equal(scoreRain(0.2), "bom");
    assert.equal(scoreRain(0.21), "arriscado");
    assert.equal(scoreRain(0.99), "arriscado");
    assert.equal(scoreRain(1), "nao_recomendado");
    assert.equal(scoreRain(4), "nao_recomendado");
  });
});

describe("temperature", () => {
  it("uses the warm band, the shoulders, and the extremes", () => {
    assert.equal(scoreTemperature(22), "otimo");
    assert.equal(scoreTemperature(30), "otimo");
    assert.equal(scoreTemperature(18), "bom");
    assert.equal(scoreTemperature(21), "bom");
    assert.equal(scoreTemperature(31), "bom");
    assert.equal(scoreTemperature(34), "bom");
    assert.equal(scoreTemperature(17.9), "arriscado");
    assert.equal(scoreTemperature(35), "arriscado");
    assert.equal(scoreTemperature(37), "arriscado");
    assert.equal(scoreTemperature(38), "nao_recomendado");
  });
});

describe("cloud cover", () => {
  it("stops at bom", () => {
    assert.equal(scoreCloud(40), "otimo");
    assert.equal(scoreCloud(41), "bom");
    assert.equal(scoreCloud(100), "bom");
    assert.equal(verdictForSample({ ...calm, cloudCoverPercent: 90 }).level, "bom");
  });
});

describe("final level", () => {
  it("picks the worst variable", () => {
    const result = verdictForSample({
      windKmh: 10,
      rainMmPerHour: 0.4,
      temperatureC: 40,
      cloudCoverPercent: 10,
    });
    assert.equal(result.level, "nao_recomendado");
    assert.equal(result.label, "não recomendado");
    assert.deepEqual(result.limiting, ["temperature"]);
  });

  it("lets rain reach não recomendado even when wind is only capped", () => {
    const result = verdictForSample({ ...calm, windKmh: 60, rainMmPerHour: 1.5 });
    assert.equal(result.factors.wind, "arriscado");
    assert.equal(result.level, "nao_recomendado");
    assert.deepEqual(result.limiting, ["rain"]);
  });

  it("lists every variable that ties for the worst level", () => {
    const result = verdictForSample({
      ...calm,
      windKmh: 28,
      rainMmPerHour: 0.5,
    });
    assert.equal(result.level, "arriscado");
    assert.deepEqual(result.limiting, ["wind", "rain"]);
  });

  it("ignores heavy rain on a covered court and still counts cloud", () => {
    const soaked = verdictForSample(
      { ...calm, rainMmPerHour: 3, cloudCoverPercent: 10 },
      { covered: true },
    );
    assert.equal(soaked.factors.rain, "nao_recomendado");
    assert.equal(soaked.level, "otimo");
    assert.equal(soaked.label, "ótimo pra play");
    assert.deepEqual(soaked.ignored, ["rain"]);

    const cloudy = verdictForSample(
      { ...calm, rainMmPerHour: 3, cloudCoverPercent: 100 },
      { covered: true },
    );
    assert.equal(cloudy.factors.cloud, "bom");
    assert.equal(cloudy.level, "bom");
    assert.deepEqual(cloudy.limiting, ["cloud"]);

    const open = verdictForSample({ ...calm, rainMmPerHour: 3, cloudCoverPercent: 10 });
    assert.equal(open.level, "nao_recomendado");
    assert.deepEqual(open.limiting, ["rain"]);
    assert.deepEqual(open.ignored, []);

    const hot = verdictForSample(
      { ...calm, rainMmPerHour: 0, temperatureC: 39 },
      { covered: true },
    );
    assert.equal(hot.level, "nao_recomendado");
    assert.deepEqual(hot.limiting, ["temperature"]);
  });
});
