import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_WEIGHTS, overallScore, rankRows, type Pillars } from "./score";

const five = (v: number | null): Pillars => ({
  health: v, economy: v, education: v, environment: v, safety_infra: v,
});

describe("overallScore matches the Python function", () => {
  it("rescales weights when a pillar is missing", () => {
    const p = { ...five(50), health: 100, safety_infra: null };
    const w = { health: 0.2, economy: 0.2, education: 0.2, environment: 0.2, safety_infra: 0.2 };
    expect(overallScore(p, w)).toBeCloseTo(62.5);
  });
  it("is null below four pillars or with no weight", () => {
    expect(overallScore({ ...five(1), health: null, economy: null }, DEFAULT_WEIGHTS)).toBeNull();
    expect(overallScore(five(50), { ...DEFAULT_WEIGHTS, health: 0, economy: 0, education: 0, environment: 0, safety_infra: 0 })).toBeNull();
  });
  it("rejects a negative weight", () => {
    expect(() => overallScore(five(50), { ...DEFAULT_WEIGHTS, health: -1 })).toThrow("negative");
  });
  it("ranks equal scores together and leaves missing ones unranked", () => {
    const rows = [
      { iso3: "AAA", pillars: five(40) },
      { iso3: "BBB", pillars: five(60) },
      { iso3: "CCC", pillars: five(null) },
      { iso3: "DDD", pillars: five(40) },
    ];
    expect(rankRows(rows, DEFAULT_WEIGHTS).map((r) => [r.iso3, r.rank])).toEqual([
      ["BBB", 1], ["AAA", 2], ["DDD", 2], ["CCC", null],
    ]);
  });
});

const exported = new URL("../../public/data/scores/scores.json", import.meta.url);

describe.skipIf(!existsSync(exported))("exported scores", () => {
  it("agree with Python to 0.01 on every row", () => {
    const rows = JSON.parse(readFileSync(exported, "utf-8")) as { pillars: Pillars; overall: number | null }[];
    let worst = 0;
    for (const row of rows) {
      const mine = overallScore(row.pillars, DEFAULT_WEIGHTS);
      expect(mine === null).toBe(row.overall === null);
      if (mine !== null) worst = Math.max(worst, Math.abs(mine - (row.overall as number)));
    }
    expect(rows.length).toBeGreaterThan(1000);
    expect(worst).toBeLessThan(0.01);
  });
});
