import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { FILES, type Culture, type Manifest } from "./data";

const read = <T>(path: string) => JSON.parse(readFileSync(new URL(`../../public/data/${path}`, import.meta.url), "utf-8")) as T;
const codes = Object.keys(read<Manifest>("manifest.json").countries!);
const culture = () => read<Culture>(FILES.culture[0]);

it("the culture file has the shape the site expects", () => {
  expect(FILES.culture[1].safeParse(culture()).error).toBeUndefined();
});

it("every country has three to six short tips, and no tip twice", () => {
  const faults: string[] = [];
  const { countries } = culture();
  expect(Object.keys(countries).sort()).toEqual([...codes].sort());
  for (const [iso3, { tips }] of Object.entries(countries)) {
    if (tips.length < 3 || tips.length > 6) faults.push(`${iso3}: ${tips.length} tips`);
    if (new Set(tips.map((t) => t.text)).size !== tips.length) faults.push(`${iso3}: the same tip twice`);
    for (const { text } of tips) if (text.length > 200 || !/[.?!]$/.test(text)) faults.push(`${iso3}: ${text}`);
  }
  expect(faults).toEqual([]);
});
