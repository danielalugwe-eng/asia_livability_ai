import { describe, expect, it } from "vitest";
import { cap, countries, lift, onSphere, rest, solid, TALLEST } from "./globe";

const lengths = (a: ArrayLike<number>) => Array.from({ length: a.length / 3 }, (_, i) => Math.hypot(a[3 * i], a[3 * i + 1], a[3 * i + 2]));

describe("globe shapes", () => {
  it("puts places where they belong", () => {
    const [x, y, z] = onSphere(0, 0);
    expect([x, y, z].map((n) => Math.round(n) + 0)).toEqual([0, 0, 1]);
    expect(onSphere(0, 90)[1]).toBeCloseTo(1); // north is up
    expect(onSphere(90, 0)[0]).toBeCloseTo(1); // east is right
  });
  it("covers a surface completely, with pieces small enough to follow the curve", () => {
    const square = [[[60, 0], [80, 0], [80, 20], [60, 20]]] as [number, number][][];
    const positions = cap(square);
    let total = 0;
    for (let i = 0; i < positions.length; i += 9) {
      const [a, b, c] = [0, 3, 6].map((o) => [positions[i + o], positions[i + o + 1], positions[i + o + 2]]);
      const u = a.map((n, k) => b[k] - n);
      const v = a.map((n, k) => c[k] - n);
      total += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
    }
    const exact = (20 * Math.PI) / 180 * Math.sin((20 * Math.PI) / 180);
    expect(total / exact).toBeCloseTo(1, 2);
    expect(Math.min(...lengths(positions))).toBeGreaterThan(0.999);
  });
  it("hides the bottom of the walls inside the globe, even for the tallest block", () => {
    const { positions } = solid(countries.get("JPN")!.polygons);
    expect(Math.min(...lengths(positions)) * lift(100)).toBeLessThan(1);
    expect(Math.max(...lengths(positions))).toBeCloseTo(1, 5);
  });
  it("raises blocks in proportion to the score", () => {
    expect(lift(100)).toBeCloseTo(1 + TALLEST);
    expect(lift(80) - 1).toBeCloseTo(2 * (lift(40) - 1));
    expect(lift(null)).toBeLessThan(lift(5));
    expect(lift(null)).toBeGreaterThan(1);
  });
  it("has all 47 countries and the rest of the world", () => {
    expect(countries.size).toBe(47);
    expect(countries.get("PSE")!.polygons).toHaveLength(2); // the West Bank and Gaza
    expect([...countries.values()].filter((c) => c.tiny).map((c) => c.iso3).sort()).toEqual(["BHR", "MDV", "SGP"]);
    expect([...countries.values()].every((c) => c.polygons.length > 0)).toBe(true);
    expect(rest.length).toBeGreaterThan(300);
    const [east, north] = countries.get("THA")!.centre; // on land, not in the gulf that its coast surrounds
    expect(east).toBeGreaterThan(100);
    expect(north).toBeGreaterThan(14.5);
    const [lon, lat] = countries.get("IND")!.centre;
    expect(lon).toBeGreaterThan(75);
    expect(lon).toBeLessThan(83);
    expect(lat).toBeGreaterThan(18);
    expect(lat).toBeLessThan(27);
  });
});
