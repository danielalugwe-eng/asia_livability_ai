import { readFileSync } from "node:fs";
import { describe, expect, it, test } from "vitest";
import type { Core } from "./data";
import { COVERS, INDICATORS, carriedShare, newestFigures, withoutCrime } from "./indicators";
import { PILLARS } from "./score";

const read = (name: string) => JSON.parse(readFileSync(new URL(`../../public/data/${name}`, import.meta.url), "utf-8"));

describe("indicator names", () => {
  it("cover every code in the data", () => {
    const codes = new Set((read("scores/indicators.json") as Core["indicators"]).map((r) => r.indicator));
    expect([...codes].sort()).toEqual(Object.keys(INDICATORS).sort());
  });
});

describe("the newest figure", () => {
  const row = (year: number, value: number, status: string) => ({ iso3: "AAA", indicator: "UNDP.MYS", year, value, status, unit: "years", source: "x" });
  it("is the last published one, never one that was filled in", () => {
    const core = {
      indicators: [row(2003, 5, "real"), row(2004, 6, "interpolated"), row(2005, 7, "real"), row(2006, 7, "carried")],
      quality: { omitted: [{ iso3: "AAA", indicator: "VC.IHR.PSRC.P5", name: "Homicide rate", last_year: 2009 }], rejected: [], jumps: [] },
    } as unknown as Core;
    const found = newestFigures(core, "AAA");
    const school = found.find((f) => f.code === "UNDP.MYS")!;
    expect([school.newest!.year, school.newest!.value, school.first]).toEqual([2005, 7, 2003]);
    expect(found.find((f) => f.code === "VC.IHR.PSRC.P5")).toMatchObject({ newest: undefined, expired: 2009 });
  });
});

describe("honest labels", () => {
  const row = (iso3: string, indicator: string, status = "real") => ({ iso3, indicator, year: 2025, value: 1, status, unit: "", source: "x" });
  const score = (iso3: string, safety_infra: number | null) => ({ iso3, year: 2025, pillars: { safety_infra } });
  const core = {
    manifest: { latest_year: 2025 },
    scores: [score("AAA", 90), score("BBB", 90), score("CCC", null)],
    indicators: [row("AAA", "VC.IHR.PSRC.P5"), row("BBB", "IT.NET.USER.ZS", "carried"), row("BBB", "SP.POP.TOTL", "carried")],
  } as unknown as Core;
  it("name the countries with a safety score but no crime figure", () => expect(withoutCrime(core)).toEqual(["BBB"]));
  it("count only the figures that are scored", () => expect(carriedShare(core)).toBe(50));
});

test("every topic says what it counts and what it leaves out", () => {
  for (const p of PILLARS) {
    expect(COVERS[p].counts.length).toBeGreaterThan(10);
    expect(COVERS[p].not.length).toBeGreaterThan(10);
  }
});
