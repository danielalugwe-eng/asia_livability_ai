import { existsSync, readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import type { Country, Manifest } from "./data";

const at = (path: string) => new URL(`../../public/${path}`, import.meta.url);
const read = <T>(path: string) => JSON.parse(readFileSync(at(path), "utf-8")) as T;
const codes = Object.keys(read<Manifest>("data/manifest.json").countries!);

it("every country has a history with a source, and three landmarks with a credited photo", () => {
  const faults: string[] = [];
  for (const iso3 of codes) {
    if (!existsSync(at(`data/countries/${iso3}.json`))) { faults.push(`${iso3}: no file`); continue; }
    const { history, places } = read<Country>(`data/countries/${iso3}.json`);
    if (history.text.length < 100 || !history.sources.length) faults.push(`${iso3}: history`);
    if (places.length < 3) faults.push(`${iso3}: ${places.length} landmarks`);
    for (const { name, photo } of places) {
      if (!photo?.author || !photo.licence || !existsSync(at(`photos/${iso3}/${photo.file}`))) faults.push(`${iso3}: photo of ${name}`);
    }
  }
  expect(faults).toEqual([]);
});

it("no photo is left in the folder without a credit", () => {
  const spare = codes.flatMap((iso3) => {
    const used = new Set(read<Country>(`data/countries/${iso3}.json`).places.map((p) => p.photo?.file));
    return readdirSync(at(`photos/${iso3}`)).filter((file) => !used.has(file)).map((file) => `${iso3}/${file}`);
  });
  expect(spare).toEqual([]);
});

it("every country has a flag, and the flags have their licence", () => {
  expect(codes.filter((iso3) => !existsSync(at(`flags/${iso3}.svg`)))).toEqual([]);
  expect(existsSync(at("licences/flag-icons.txt"))).toBe(true);
});
