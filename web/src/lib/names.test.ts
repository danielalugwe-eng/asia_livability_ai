import { expect, test } from "vitest";
import manifest from "../../public/data/manifest.json";
import { aside, mapName, spread } from "./names";
import { spots } from "./shapes";

const box = (id: string, x: number, y: number) => ({ id, x, y, w: 60, h: 20 });

test("a name gives way to an earlier one it would touch, and only then", () => {
  expect(spread([box("a", 100, 100), box("b", 130, 105), box("c", 200, 100)], [])).toEqual(new Set(["a", "c"]));
});

test("no name is written over a button or outside the map", () => {
  const button = { left: 80, right: 140, top: 90, bottom: 110 };
  expect(spread([box("a", 100, 100), box("b", 300, 100), box("c", 10, 100)], [button], { w: 400, h: 200 })).toEqual(new Set(["b"]));
});

test("a chosen name under a button steps to the nearest free place", () => {
  const button = { left: 80, right: 140, top: 90, bottom: 110 };
  const room = { w: 400, h: 200 };
  const moved = aside(box("a", 100, 98), [button], room);
  expect(spread([moved], [button], room)).toEqual(new Set(["a"]));
  expect(Math.hypot(moved.x - 100, moved.y - 98)).toBeLessThan(30);
  expect(aside(box("b", 300, 100), [button], room)).toEqual(box("b", 300, 100)); // already free: it stays
});

test("the map uses everyday names, and all 47 countries have a name and a place", () => {
  expect(mapName("PRK", "Korea, Dem. People's Rep.")).toBe("North Korea");
  expect(mapName("JPN", "Japan")).toBe("Japan");
  const all = Object.entries(manifest.countries);
  expect(all).toHaveLength(47);
  for (const [iso3, name] of all) {
    expect(mapName(iso3, name)).not.toMatch(/,|Rep\./);
    expect(spots.get(iso3)?.every(Number.isFinite)).toBe(true);
  }
});
