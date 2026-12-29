import { expect, test } from "vitest";
import places from "../../public/data/places.json";
import { flyingTime, kilometres } from "./distance";

const spot = (code: string) => {
  const row = [...Object.values(places.airports).flat(), ...places.elsewhere].find((a) => a[0] === code)!;
  return [row[3], row[4]] as [number, number];
};
const between = (a: string, b: string) => kilometres(spot(a), spot(b));

test("distances match published great-circle distances within 1%", () => {
  for (const [a, b, km] of [["DXB", "SIN", 5842], ["LHR", "JFK", 5540], ["SYD", "HND", 7820]] as const) {
    expect(Math.abs(between(a, b) / km - 1)).toBeLessThan(0.01);
  }
  expect(between("SIN", "SIN")).toBe(0);
});

test("the shorter way round is used across the date line", () => {
  expect(kilometres([0, 179], [0, -179])).toBeCloseTo(222.4, 0);
});

test("the flying time is a range, and there is none for a very short way", () => {
  const [low, high] = flyingTime(5842)!; // Dubai to Singapore takes a little over 7 hours
  expect(low).toBeLessThan(7);
  expect(high).toBeGreaterThan(7.5);
  expect(high - low).toBeLessThan(3);
  expect(flyingTime(60)).toBeNull();
  expect(flyingTime(19_605)).toBeNull(); // no airliner flies that far
});
