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
    assert.equal(forecast.verdict.summary, "Chuva à tarde. Praia só até 14h.");
    assert.doesNotMatch(forecast.verdict.summary, /cobert/i);
  });

  it("names the rain period and the last dry hour from the forecast", () => {
    const hours = [8, 9, 10, 11, 12, 13, 16, 18].map((hour) => ({
      hour,
      ...pleasant,
      rainMmPerHour: hour >= 12 && hour < 18 ? 1.1 : 0,
    }));
    const forecast = renderForecast({
      id: "praia",
      covered: false,
      now: "2026-12-05T09:10",
      hours: day(hours),
    });

    assert.equal(forecast.verdict.summary, "Chuva à tarde. Praia só até 12h.");
  });

  it("drops the beach cutoff when rain has already started the play day", () => {
    const forecast = renderForecast({
      id: "praia",
      covered: false,
      now: "2026-12-05T08:00",
      hours: day([
        { hour: 8, ...pleasant, rainMmPerHour: 1 },
        { hour: 9, ...pleasant, rainMmPerHour: 1.2 },
      ]),
    });

    assert.equal(forecast.verdict.summary, "Chuva de manhã.");
  });

  it("does not let heavy rain downgrade a covered court or use the beach cutoff", () => {
    const forecast = renderForecast({
      id: "arena-bts",
      covered: true,
      coveredCourts: 3,
      now: "2026-12-05T14:20",
      hours: day([
        { hour: 12, ...pleasant, rainMmPerHour: 0 },
        { hour: 14, ...pleasant, rainMmPerHour: 3 },
        { hour: 16, ...pleasant, rainMmPerHour: 2 },
      ]),
    });

    assert.equal(forecast.verdict.level, "otimo");
    assert.equal(forecast.verdict.label, "ótimo pra play");
    assert.equal(forecast.verdict.summary, "Chuva hoje, mas as 3 quadras cobertas rolam.");
    assert.doesNotMatch(forecast.verdict.summary, /praia só até/i);

    const cloudy = renderForecast({
      id: "arena-bts",
      covered: true,
      coveredCourts: 3,
      now: "2026-12-05T14:20",
      hours: day([{ hour: 14, ...pleasant, rainMmPerHour: 3, cloudCoverPercent: 100 }]),
    });
    assert.equal(cloudy.verdict.level, "bom");
    assert.equal(cloudy.verdict.summary, "Chuva hoje, mas as 3 quadras cobertas rolam.");
  });
});

describe("seed points", () => {
  it("covers Arena BTS, Arena Santista and Família, and leaves the other points open", () => {
    assert.equal(POINTS.length, 28);
    const italiano = POINTS.find((point) => point.id === "point-do-italiano");
    assert.equal(italiano?.latitude, -23.9734367);
    assert.equal(italiano?.longitude, -46.3239932);
    const peruibe = POINTS.find((point) => point.id === "quadras-beach-tennis-parque-turistico");
    assert.equal(peruibe?.latitude, -24.3296794);
    assert.equal(peruibe?.longitude, -47.0017056);
    assert.equal(peruibe?.covered, false);
    const arenaBts = POINTS.find((point) => point.id === "arena-bts");
    assert.equal(arenaBts?.kind, "arena");
    assert.equal(arenaBts?.covered, true);
    assert.deepEqual(arenaBts?.courts, { total: 5, covered: 3 });
    assert.equal(arenaBts?.latitude, -23.9774575);
    assert.equal(arenaBts?.longitude, -46.3093253);
    for (const id of ["arena-santista", "familia-beach-tennis"] as const) {
      const point = POINTS.find((item) => item.id === id);
      assert.equal(point?.covered, true);
      assert.equal(point?.courts, undefined);
    }
    const covered = new Set(["arena-bts", "arena-santista", "familia-beach-tennis"]);
    assert.ok(
      POINTS.filter((point) => !covered.has(point.id)).every(
        (point) => point.covered === false && point.courts === undefined,
      ),
    );
  });
});
