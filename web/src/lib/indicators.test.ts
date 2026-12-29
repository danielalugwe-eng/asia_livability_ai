import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Core } from "./data";
import { INDICATORS, newestFigures } from "./indicators";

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
