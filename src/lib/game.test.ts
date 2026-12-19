import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  ACHIEVEMENTS,
  addXp,
  chemistryBasis,
  chemistryPercent,
  inCurrentWeek,
  isValidSet,
  isValidSuperTiebreak,
  levelForXp,
  nicknameProblem,
  pointsFor,
  rankWeekly,
  setError,
  sumXp,
  unlockedAchievements,
  weekStart,
} from "./game";
import { playConfig } from "./play-config";

describe("química", () => {
  it("uses round(100*(wins+2)/(games+4)) only at 3 games", () => {
    assert.equal(chemistryPercent(15, 16), 85);
    assert.equal(chemistryPercent(0, 3), 29);
    assert.equal(chemistryPercent(1, 2), null);
    assert.equal(chemistryPercent(0, 0), null);
  });

  it("always names the game count", () => {
    assert.equal(chemistryBasis(16), "Baseado em 16 jogos");
    assert.equal(chemistryBasis(1), "Baseado em 1 jogo");
  });
});

describe("XP", () => {
  it("only adds", () => {
    assert.equal(addXp(10, 5), 15);
    assert.throws(() => addXp(10, 0), /XP só soma/);
    assert.throws(() => addXp(10, -3), /XP só soma/);
    assert.throws(() => sumXp([{ playerId: "a", amount: -1, reason: "check_in", createdAt: "2026-12-09T12:00:00.000Z" }]), /XP só soma/);
  });

  it("keeps the provisional level thresholds", () => {
    assert.deepEqual(playConfig.levels.map((level) => level.xp), [0, 150, 400, 800, 1500]);
    assert.equal(levelForXp(0).current.name, "Areia");
    assert.equal(levelForXp(149).current.name, "Areia");
    assert.equal(levelForXp(150).current.name, "Onda");
    assert.equal(levelForXp(1250).current.name, "Sol");
    assert.equal(levelForXp(1500).current.name, "Lenda da orla");
    assert.equal(levelForXp(1250).next?.xp, 1500);
  });
});

describe("weekly reset", () => {
  it("starts the new week on Monday 00:00 America/Sao_Paulo", () => {
    const sundayNight = new Date("2026-12-14T02:59:00.000Z");
    const mondayMidnight = new Date("2026-12-14T03:00:00.000Z");
    assert.equal(weekStart(sundayNight).toISOString(), "2026-12-07T03:00:00.000Z");
    assert.equal(weekStart(mondayMidnight).toISOString(), "2026-12-14T03:00:00.000Z");
    assert.equal(inCurrentWeek("2026-12-14T02:30:00.000Z", sundayNight), true);
    assert.equal(inCurrentWeek("2026-12-14T02:30:00.000Z", mondayMidnight), false);
    const rows = rankWeekly(
      [
        { playerId: "a", amount: 10, reason: "check_in", createdAt: "2026-12-13T15:00:00.000Z" },
        { playerId: "b", amount: 10, reason: "check_in", createdAt: "2026-12-14T15:00:00.000Z" },
      ],
      mondayMidnight,
    );
    assert.deepEqual(rows.map((row) => row.playerId), ["b"]);
  });

  it("breaks a points tie by who got there first and shares a position only on a true tie", () => {
    const now = new Date("2026-12-09T18:00:00.000Z");
    const rows = rankWeekly(
      [
        { playerId: "late", amount: 10, reason: "check_in", createdAt: "2026-12-09T16:00:00.000Z" },
        { playerId: "early", amount: 10, reason: "check_in", createdAt: "2026-12-08T16:00:00.000Z" },
        { playerId: "twin", amount: 10, reason: "check_in", createdAt: "2026-12-08T16:00:00.000Z" },
      ],
      now,
    );
    assert.equal(rows.find((row) => row.playerId === "early")?.position, 1);
    assert.equal(rows.find((row) => row.playerId === "twin")?.position, 1);
    assert.equal(rows.find((row) => row.playerId === "late")?.position, 3);
  });
});

describe("set validation", () => {
  it("accepts 6 with a two-game margin, 7-5 and 7-6", () => {
    assert.equal(isValidSet(6, 4), true);
    assert.equal(isValidSet(6, 0), true);
    assert.equal(isValidSet(7, 5), true);
    assert.equal(isValidSet(6, 7), true);
    assert.equal(isValidSet(6, 5), false);
    assert.equal(isValidSet(8, 6), false);
  });

  it("allows a super tie-break only when configured, on the third set", () => {
    assert.equal(isValidSuperTiebreak(10, 8), true);
    assert.equal(isValidSuperTiebreak(10, 9), false);
    assert.equal(setError([{ us: 6, them: 4 }], "one"), null);
    assert.equal(setError([{ us: 6, them: 5 }], "one"), "Set termina em 6 com 2 de vantagem, ou 7–5 / 7–6.");
    assert.equal(
      setError(
        [
          { us: 6, them: 4 },
          { us: 4, them: 6 },
          { us: 10, them: 8 },
        ],
        "bestof3",
        true,
      ),
      null,
    );
    assert.equal(
      setError(
        [
          { us: 6, them: 4 },
          { us: 4, them: 6 },
          { us: 10, them: 8 },
        ],
        "bestof3",
        false,
      ),
      "Set termina em 6 com 2 de vantagem, ou 7–5 / 7–6.",
    );
  });
});

describe("points config", () => {
  it("keeps the provisional awards and refuses rain or não recomendado achievements", () => {
    assert.equal(playConfig.points.checkIn, 10);
    assert.equal(playConfig.points.scoreConfirmed, 5);
    assert.equal(playConfig.points.win, 3);
    assert.equal(playConfig.points.intentKept, 5);
    assert.equal(playConfig.points.achievement, 20);
    assert.equal(pointsFor("check_in"), 10);
    assert.equal(playConfig.scoreConfirmationsRequired, 1);
    assert.equal(playConfig.scoreExpiryHours, 48);
    assert.equal(playConfig.superTiebreakAllowed, true);
    assert.equal(playConfig.scoreWithNonFriends, false);
    assert.equal(playConfig.rankingPerPoint, "weekly");
    const blob = JSON.stringify(ACHIEVEMENTS);
    assert.doesNotMatch(blob, /chuva|não recomendado|nao_recomendado/i);
    const earned = unlockedAchievements({
      checkIns: [
        { pointId: "a", at: "2026-12-09T18:00:00.000Z", verdict: "nao_recomendado" },
        { pointId: "a", at: "2026-12-09T19:00:00.000Z", verdict: "nao_recomendado" },
        { pointId: "a", at: "2026-12-09T20:00:00.000Z", verdict: "nao_recomendado" },
        { pointId: "a", at: "2026-12-09T21:00:00.000Z", verdict: "nao_recomendado" },
        { pointId: "a", at: "2026-12-09T22:00:00.000Z", verdict: "nao_recomendado" },
      ],
      confirmedMatches: 0,
      wins: 0,
      chemistryAtLeast80: false,
      confirmedWithoutContest: 0,
      contested: 0,
    });
    assert.equal(earned.includes("leu-o-tempo"), false);
    assert.equal(earned.includes("primeiro-check-in"), true);
    const sql = readFileSync(new URL("../../supabase/migrations/20261217000000_social.sql", import.meta.url), "utf8");
    assert.match(sql, /check_in[\s\S]{0,80}10/);
    assert.match(sql, /score_confirmed[\s\S]{0,40}5/);
    assert.match(sql, /achievement[\s\S]{0,40}20/);
  });

  it("rejects a short or decorated nickname", () => {
    assert.equal(nicknameProblem("ab"), "Mínimo de 3 caracteres");
    assert.equal(nicknameProblem("Lucas"), "Use só letras minúsculas, números, ponto e _");
    assert.equal(nicknameProblem("lucas.bt"), null);
  });
});
