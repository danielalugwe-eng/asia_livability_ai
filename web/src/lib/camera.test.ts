import { describe, expect, it } from "vitest";
import { around, clamp, eye, home, toward } from "./camera";
import { countries } from "./globe";

describe("the view of the globe", () => {
  it("flies to a country, closer for a small one", () => {
    const [japan, china] = [around(["JPN"], 1.5), around(["CHN"], 1.5)];
    expect(japan.lon).toBeCloseTo(countries.get("JPN")!.centre[0], 0);
    expect(japan.far).toBeLessThan(china.far);
    expect(around(["XXX"], 1.5)).toEqual(home(1.5));
  });
  it("holds several countries at once", () => {
    const both = around(["TUR", "JPN"], 1.5);
    expect(both.lon).toBeGreaterThan(50);
    expect(both.lon).toBeLessThan(120);
    expect(both.far).toBeGreaterThan(around(["JPN", "KOR"], 1.5).far);
  });
  it("stands further back on a narrow phone", () => {
    expect(home(0.8).far).toBeGreaterThan(home(1.5).far);
  });
  it("turns the short way round and arrives exactly", () => {
    const goal = { lon: -170, lat: 10, far: 1 };
    expect(toward({ lon: 170, lat: 10, far: 1 }, goal, 0.5).lon).toBeCloseTo(180);
    let now = { lon: 90, lat: 0, far: 3 };
    for (let i = 0; i < 200; i++) now = toward(now, goal, 0.1);
    expect(now).toEqual(goal);
  });
  it("never goes under the surface or over the pole", () => {
    expect(clamp({ lon: 0, lat: 200, far: -4 })).toEqual({ lon: 0, lat: 80, far: 0.45 });
    for (const far of [0.45, 1, 2, 6]) expect(Math.hypot(...eye({ lon: 100, lat: 40, far }).position)).toBeGreaterThan(1.2);
  });
});
