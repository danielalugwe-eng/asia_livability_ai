import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { FILES, type Life, type Manifest } from "./data";

const read = <T>(path: string) => JSON.parse(readFileSync(new URL(`../../public/data/${path}`, import.meta.url), "utf-8")) as T;

it("every country has three to seven short facts, one of them about sport", () => {
  const life = read<Life>(FILES.life[0]);
  expect(FILES.life[1].safeParse(life).error).toBeUndefined();
  expect(Object.keys(life.countries).sort()).toEqual(Object.keys(read<Manifest>("manifest.json").countries!).sort());
  const faults: string[] = [];
  for (const [iso3, facts] of Object.entries(life.countries)) {
    if (facts.length < 3 || facts.length > 7) faults.push(`${iso3}: ${facts.length} facts`);
    if (iso3 !== "PRK" && !facts.some((f) => f.topic === "Fitness")) faults.push(`${iso3}: nothing about sport`);
    if (!facts.some((f) => f.topic === "Remote workers")) faults.push(`${iso3}: nothing about remote work`);
    if (new Set(facts.map((f) => f.text)).size !== facts.length) faults.push(`${iso3}: the same fact twice`);
    for (const { text } of facts) if (text.length > 200 || !/[.?!]$/.test(text)) faults.push(`${iso3}: ${text}`);
  }
  expect(faults).toEqual([]);
});
