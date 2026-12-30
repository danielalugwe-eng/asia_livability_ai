import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { monthsOf, weatherInWords } from "./climate";
import { climate } from "./data";

test("months in a row are joined, also over the new year", () => {
  expect(monthsOf("222000000022", "2")).toBe("Nov to Mar");
  expect(monthsOf("000002000020", "2")).toBe("Jun, Nov");
  expect(monthsOf("000000000000", "2")).toBe("");
  expect(monthsOf("222222222222", "2")).toBe("");
});

test("the weather is said in one or two short sentences", () => {
  expect(weatherInWords([[27, 27, 27, 28, 28, 27, 26, 26, 27, 28, 28, 27], "222000000012"])).toBe("About 26 to 28°C all year. Wetter months: Dec to Mar.");
  expect(weatherInWords([[5, 6, 9, 14, 19, 22, 26, 27, 23, 18, 12, 7], "111111111111"])).toBe("Warmest in Aug, about 27°C. Coldest in Jan, about 5°C. Rain is spread over the year.");
  expect(weatherInWords([[14, 16, 21, 27, 33, 35, 36, 36, 33, 27, 20, 15], "000000000000"])).toContain("Very little rain in a year, but sudden heavy rain can bring floods.");
  expect(weatherInWords([[27, 27, 27, 27, 27, 27, 27, 27, 27, 27, 27, 27], "111111100111"])).toContain("Drier months: Aug to Sep.");
});

test("a small island shows the weather of its coast, not of its mountain top", () => {
  const coast = (iso3: string, spot: string) => (JSON.parse(readFileSync(new URL(`../../public/data/climate/${iso3}.json`, import.meta.url), "utf-8")) as { places: Record<string, [number[], string]> }).places[spot][0];
  expect(Math.min(...coast("PHL", "9.175,124.719"))).toBeGreaterThan(24); // Camiguin
  expect(Math.max(...coast("JPN", "30.333,130.5"))).toBeGreaterThan(24); // Yakushima
  expect(Math.min(...coast("THA", "9.504,99.994"))).toBeGreaterThan(24); // Ko Samui
});

test("the weather files have the shape the site expects", () => {
  for (const iso3 of ["IDN", "JPN", "MDV"]) {
    const file = JSON.parse(readFileSync(new URL(`../../public/data/climate/${iso3}.json`, import.meta.url), "utf-8"));
    expect(climate.safeParse(file).error).toBeUndefined();
  }
});
