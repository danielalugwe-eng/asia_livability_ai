import { expect, test } from "vitest";
import file from "../../public/data/places.json";
import type { Places } from "./data";
import { meant, offer, people, placesOf, search, stops } from "./places";

const data = file as unknown as Places;
const names = (iso3: string, text: string) => search(placesOf(data, iso3), text).map((s) => s.name);

test("a city is found without accents or capitals", () => {
  expect(names("JPN", "KYOTO")).toContain("Kyoto");
  expect(names("TUR", "istanbul").length).toBeGreaterThan(1); // the city and its airports
});

test("an airport is found by its code and its town", () => {
  expect(names("ARE", "dxb")).toEqual(["Dubai International Airport"]);
  expect(names("ARE", "dubai").length).toBeGreaterThan(1);
});

test("populations are rounded, and zero means not known", () => {
  expect(people(8_336_599)).toBe("about 8,300,000 people");
  expect(people(0)).toBe("population not known");
});

test("typing offers a short list, with an exact code first", () => {
  const all = stops(data, (c) => c);
  expect(offer(all, "d")).toEqual([]);
  expect(offer(all, "sin")[0].code).toBe("SIN");
  expect(offer(all, "DUBAI").map((s) => s.code)).toEqual(expect.arrayContaining(["DXB", "DWC"]));
  expect(offer(all, "airport").length).toBe(40);
});

test("a typed code or a chosen line means one airport, and other text means none", () => {
  const all = stops(data, (c) => c);
  expect(meant(all, "dxb")?.code).toBe("DXB");
  expect(meant(all, all[5].text)).toBe(all[5]);
  expect(meant(all, "Dubai")).toBeUndefined();
  expect(meant(all, "goa")).toBeUndefined(); // Goa in India, not the code of Genoa
  expect(meant(all, "Ise")).toBeUndefined();
  expect(meant(all, "GOA")?.code).toBe("GOA");
  expect(all.find((s) => s.code === "LHR")!.text).toContain("United Kingdom");
  expect(new Set(all.map((s) => s.text)).size).toBe(all.length);
});
