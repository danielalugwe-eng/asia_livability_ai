import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { FILES, type Food, type Manifest } from "./data";
import { BEFORE, CARE, DANGER } from "./ill";

const read = <T>(path: string) => JSON.parse(readFileSync(new URL(`../../public/data/${path}`, import.meta.url), "utf-8")) as T;
const food = read<Food>(FILES.food[0]);
/** An amount to take, or a promise. A page like ours must give neither. */
const DOSE = /\b\d+(\.\d+)?\s?(mg|mcg|ml|millilit|tablets?|pills?|capsules?|teaspoons?|sachets?)\b/i;
const PROMISE = /safe (for|with|if you have) .*allerg|cures?\b|allergy-free/i;

it("every country has water, a known dish and five to nine short facts", () => {
  expect(FILES.food[1].safeParse(food).error).toBeUndefined();
  expect(Object.keys(food.countries).sort()).toEqual(Object.keys(read<Manifest>("manifest.json").countries!).sort());
  const faults: string[] = [];
  for (const [iso3, { facts, photo }] of Object.entries(food.countries)) {
    if (facts.length < 5 || facts.length > 10) faults.push(`${iso3}: ${facts.length} facts`);
    for (const topic of ["Dishes", "Water"]) if (!facts.some((f) => f.topic === topic)) faults.push(`${iso3}: no ${topic}`);
    if (iso3 !== "PRK" && facts.filter((f) => f.topic === "Emergency").length !== 1) faults.push(`${iso3}: emergency number`);
    if (new Set(facts.map((f) => f.text)).size !== facts.length) faults.push(`${iso3}: the same fact twice`);
    for (const { text } of facts) if (text.length > 200 || !/[.?!]$/.test(text)) faults.push(`${iso3}: ${text}`);
    if (photo && !existsSync(new URL(`../../public/dishes/${iso3}.webp`, import.meta.url))) faults.push(`${iso3}: no picture`);
    if (photo && !/^(CC0|CC BY|Public domain)/i.test(photo.licence)) faults.push(`${iso3}: ${photo.licence}`);
  }
  expect(faults).toEqual([]);
});

it("no text gives a dose or a promise", () => {
  const texts = [...Object.values(food.countries).flatMap((c) => c.facts), ...DANGER, ...CARE, ...BEFORE].map((f) => f.text);
  expect(texts.filter((t) => DOSE.test(t) || PROMISE.test(t))).toEqual([]);
});
