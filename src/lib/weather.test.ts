import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { POINTS } from "./points";
import { renderForecast, type HourPoint } from "./weather";

function day(values: Array<Pick<HourPoint, "hour" | "windKmh" | "rainMmPerHour" | "temperatureC" | "cloudCoverPercent">>): HourPoint[] {
  return values.map((value) => ({
    time: `2026-12-05T${String(value.hour).padStart(2, "0")}:00`,
    date: "2026-12-05",
    hour: value.hour,
    temperatureC: value.temperatureC,
    windKmh: value.windKmh,
    rainMmPerHour: value.rainMmPerHour,
    cloudCoverPercent: value.cloudCoverPercent,
  }));
}

const pleasant = {
  windKmh: 8,
  rainMmPerHour: 0,
  temperatureC: 27,
  cloudCoverPercent: 15,
};

describe("renderForecast", () => {
  it("scores the clock hour, not the daily rain total", () => {
    const forecast = renderForecast({
      id: "point",
      covered: false,
      now: "2026-12-05T14:20",
      hours: day([
        { hour: 13, ...pleasant, rainMmPerHour: 0 },
        { hour: 14, ...pleasant, rainMmPerHour: 1.4 },
        { hour: 15, ...pleasant, rainMmPerHour: 0 },
      ]),
    });

    assert.equal(forecast.verdict.level, "nao_recomendado");
    assert.equal(forecast.verdict.label, "não recomendado");
    assert.equal(forecast.rainMmPerHour, 1.4);
    assert.match(forecast.verdict.summary, /1,4 mm\/h/);
  });

  it("drops rain and cloud for a covered court at that same hour", () => {
    const forecast = renderForecast({
      id: "arena",
      covered: true,
      now: "2026-12-05T14:20",
      hours: day([{ hour: 14, ...pleasant, rainMmPerHour: 3, cloudCoverPercent: 100 }]),
    });

    assert.equal(forecast.verdict.level, "otimo");
    assert.equal(forecast.verdict.label, "ótimo pra play");
    assert.match(forecast.verdict.summary, /coberta/);
  });
});

describe("seed points", () => {
  it("keeps every point uncovered, as the owner confirmed", () => {
    assert.equal(POINTS.length, 4);
    assert.ok(POINTS.every((point) => point.covered === false));
  });
});
