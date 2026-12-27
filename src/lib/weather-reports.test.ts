import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { summarizeReports, type WeatherReport } from "./weather-reports";

const now = new Date("2026-12-27T18:00:00.000Z");

function report(partial: Partial<WeatherReport> & Pick<WeatherReport, "userId" | "condition" | "createdAt">): WeatherReport {
  return {
    id: partial.id ?? `${partial.userId}-${partial.createdAt}`,
    pointId: partial.pointId ?? "arena-bts",
    userId: partial.userId,
    condition: partial.condition,
    createdAt: partial.createdAt,
  };
}

describe("crowd weather reports", () => {
  it("picks the majority condition from the last 60 minutes", () => {
    const summary = summarizeReports(
      [
        report({ userId: "a", condition: "sol", createdAt: "2026-12-27T17:40:00.000Z" }),
        report({ userId: "b", condition: "sol", createdAt: "2026-12-27T17:50:00.000Z" }),
        report({ userId: "c", condition: "chuva", createdAt: "2026-12-27T17:55:00.000Z" }),
      ],
      "arena-bts",
      now,
    );
    assert.equal(summary?.condition, "sol");
    assert.equal(summary?.people, 3);
    assert.equal(summary?.minutesAgo, 5);
  });

  it("breaks a tie with the most recent report", () => {
    const summary = summarizeReports(
      [
        report({ userId: "a", condition: "sol", createdAt: "2026-12-27T17:20:00.000Z" }),
        report({ userId: "b", condition: "chuva", createdAt: "2026-12-27T17:48:00.000Z" }),
      ],
      "arena-bts",
      now,
    );
    assert.equal(summary?.condition, "chuva");
    assert.equal(summary?.people, 2);
    assert.equal(summary?.minutesAgo, 12);
  });

  it("drops reports older than 60 minutes", () => {
    const summary = summarizeReports(
      [report({ userId: "a", condition: "chuva", createdAt: "2026-12-27T16:59:00.000Z" })],
      "arena-bts",
      now,
    );
    assert.equal(summary, null);
  });

  it("returns nothing when nobody reported", () => {
    assert.equal(summarizeReports([], "arena-bts", now), null);
  });
});
