import { describe, expect, it } from "vitest";
import { elsewhere, outlines } from "./shapes";

const middle = (iso3: string) => {
  const points = outlines.find((o) => o.iso3 === iso3)!.d.match(/-?[\d.]+,-?[\d.]+/g)!.map((p) => p.split(",").map(Number));
  return [0, 1].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length);
};

describe("the flat map", () => {
  it("draws all 47 countries inside the picture", () => {
    expect(outlines).toHaveLength(47);
    for (const { iso3 } of outlines) {
      const [x, y] = middle(iso3);
      expect(x > 0 && x < 800 && y > 0 && y < 520, iso3).toBe(true);
    }
    expect(elsewhere).not.toMatch(/NaN|Infinity/);
  });
  it("puts north at the top and east on the right", () => {
    expect(middle("JPN")[0]).toBeGreaterThan(middle("TUR")[0]);
    expect(middle("MNG")[1]).toBeLessThan(middle("IDN")[1]);
  });
});
