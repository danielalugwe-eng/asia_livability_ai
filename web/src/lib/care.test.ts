import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { adviceLevel, isOld } from "./care";
import { FILES, type Care, type Manifest } from "./data";

const read = <T>(path: string) => JSON.parse(readFileSync(new URL(`../../public/data/${path}`, import.meta.url), "utf-8")) as T;
const codes = Object.keys(read<Manifest>("manifest.json").countries!);
const care = () => read<Care>(FILES.care[0]);

it("the warnings file has the shape the site expects", () => {
  expect(FILES.care[1].safeParse(care()).error).toBeUndefined();
});

it("every country has two to ten short warnings, and none twice", () => {
  const faults: string[] = [];
  const { countries } = care();
  expect(Object.keys(countries).sort()).toEqual([...codes].sort());
  for (const [iso3, { cautions, stay_out }] of Object.entries(countries)) {
    if (cautions.length < 2 || cautions.length > 10) faults.push(`${iso3}: ${cautions.length} warnings`);
    if (new Set(cautions.map((c) => c.text)).size !== cautions.length) faults.push(`${iso3}: the same warning twice`);
    for (const { text } of cautions) if (text.length > 200 || !/[.?!]$/.test(text)) faults.push(`${iso3}: ${text}`);
    for (const { where } of stay_out) if (where.length > 250) faults.push(`${iso3}: ${where}`);
  }
  expect(faults).toEqual([]);
});

it("the level is the strongest advice, and says whether it covers the whole country", () => {
  const all = { advice: "all" as const, where: "the north" };
  const essential = { advice: "essential" as const, where: "the south" };
  expect(adviceLevel([])).toEqual({ mark: "none", text: "no warning against going" });
  expect(adviceLevel([essential])).toEqual({ mark: "some", text: "go to some parts only if you must" });
  expect(adviceLevel([essential, all])).toEqual({ mark: "some", text: "do not go to some parts" });
  expect(adviceLevel([{ ...essential, where: "The whole country" }])).toEqual({ mark: "whole", text: "go only if you must" });
  expect(adviceLevel([{ ...all, where: "The whole country" }])).toEqual({ mark: "whole", text: "do not go" });
  expect(adviceLevel([all, { ...essential, where: "The rest of the country" }])).toEqual({ mark: "whole", text: "go only if you must, and not at all to some parts" });
});

it("a check older than 30 days counts as old", () => {
  expect(isOld("2026-12-30", new Date("2027-01-29T12:00:00Z"))).toBe(false);
  expect(isOld("2026-12-30", new Date("2027-01-31T12:00:00Z"))).toBe(true);
});
