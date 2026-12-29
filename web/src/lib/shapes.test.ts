import { describe, expect, it } from "vitest";
import { blocks, height, step, STEPS, FLAT } from "./shapes";

describe("3D map blocks", () => {
  it("rise in proportion to the score, from zero", () => {
    expect(height(80)).toBeCloseTo(2 * height(40));
    expect(height(100)).toBeGreaterThan(height(99));
  });
  it("stay flat without a score", () => {
    expect(height(null)).toBe(FLAT);
    expect(FLAT).toBeLessThan(height(5));
  });
  it("use the same five colours as the flat map", () => {
    expect([0, 20, 40, 60, 80, 100].map(step)).toEqual([...STEPS, STEPS[4]]);
  });
  it("cover all 47 countries, with a column for the ones too small to see", () => {
    expect(new Set(blocks.map((b) => b.iso3)).size).toBe(47);
    expect(blocks.every((b) => b.polygons.length > 0)).toBe(true);
    expect(blocks.filter((b) => b.column).map((b) => b.iso3).sort()).toEqual(["BHR", "MDV", "SGP"]);
  });
  it("put north at the top and east on the right", () => {
    const at = (iso3: string) => blocks.find((b) => b.iso3 === iso3)!.centre;
    expect(at("JPN")[0]).toBeGreaterThan(at("TUR")[0]);
    expect(at("MNG")[1]).toBeGreaterThan(at("IDN")[1]);
  });
});
