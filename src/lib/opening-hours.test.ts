import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openingStatus, weekSummary } from "./opening-hours";

function at(iso: string): Date {
  return new Date(iso);
}

describe("opening hours", () => {
  it("says an arena is open and names the closing hour", () => {
    const status = openingStatus("arena-santista", at("2026-12-28T15:00:00-03:00"));
    assert.deepEqual(status, { open: true, label: "Aberta · fecha às 22h" });
  });

  it("says a closed arena opens later the same day", () => {
    const status = openingStatus("tombeach-guaruja-beach-tennis", at("2026-12-28T14:00:00-03:00"));
    assert.deepEqual(status, { open: false, label: "Fechada · abre às 15h" });
  });

  it("says a closed arena opens tomorrow", () => {
    const status = openingStatus("arena-santista", at("2026-12-27T19:00:00-03:00"));
    assert.deepEqual(status, { open: false, label: "Fechada · abre amanhã às 8h" });
  });

  it("skips TomBeach Friday and The Best Sunday", () => {
    assert.equal(
      openingStatus("tombeach-guaruja-beach-tennis", at("2027-01-01T16:00:00-03:00"))?.label,
      "Fechada · abre amanhã às 11h",
    );
    assert.equal(
      openingStatus("the-best-beach-tennis-pg", at("2026-12-27T13:00:00-03:00"))?.label,
      "Fechada · abre amanhã às 7h",
    );
    assert.equal(
      openingStatus("the-best-beach-tennis-pg", at("2026-12-26T13:00:00-03:00"))?.label,
      "Fechada · abre seg às 7h",
    );
  });

  it("keeps a 24h arena open and hides arenas without a published hour", () => {
    assert.deepEqual(openingStatus("ct-sandeid-beach-tennis", at("2026-12-28T03:00:00-03:00")), {
      open: true,
      label: "Aberta 24h",
    });
    assert.equal(openingStatus("arena-bts", at("2026-12-28T15:00:00-03:00")), null);
    assert.equal(weekSummary("arena-santista"), "Seg–Sex 8h–22h · Sáb–Dom 9h–18h");
  });
});
