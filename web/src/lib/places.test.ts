import { expect, test } from "vitest";
import file from "../../public/data/places.json";
import type { Places } from "./data";
import { airportsNear, everywhere, find, inside, mentions, meant, offer, people, placeAt, placesOf, search, stops } from "./places";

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

const NAMES: Record<string, string> = { IDN: "Indonesia", THA: "Thailand", IND: "India", TUR: "Turkiye", KOR: "Korea, Rep.", SGP: "Singapore", PHL: "Philippines" };
const all = everywhere(data, NAMES);
const first = (text: string) => { const p = find(all, text)[0]; return p && `${p.kind} ${p.name} ${p.iso3}`; };

test("a famous place is found under the name people use, before a longer name", () => {
  expect(first("bali")).toBe("island Bali IDN"); // not Balikpapan, on another island
  expect(first("Koh Samui")).toBe("island Ko Samui THA");
  expect(first("ubud")).toBe("town Ubud IDN");
  expect(first("Canggu")).toBe("area Canggu IDN");
  expect(first("Boracay")).toBe("island Boracay PHL");
  expect(first("kerala")).toBe("region Kerala IND");
  expect(first("Bombay")).toBe("city Mumbai IND");
  expect(first("Göreme")).toBe("town Goreme TUR");
  expect(first("Cappadocia")).toBe("town Goreme TUR");
  expect(first("dps")).toBe("airport Denpasar I Gusti Ngurah Rai International Airport IDN");
});

test("words that only say where or what a place is do not hide it", () => {
  expect(first("Bali, Indonesia")).toBe("island Bali IDN");
  expect(first("Bali island")).toBe("island Bali IDN");
  expect(first("Goa India")).toBe("region Goa IND");
  expect(first("Phuket island")).toBe("region Phuket THA");
  expect(first("Bali Thailand")).toBeUndefined();
});

test("a town in a disputed region says so, and Jerusalem is listed once", () => {
  const every = everywhere(data, { ISR: "Israel", PAK: "Pakistan", GEO: "Georgia", IND: "India" });
  for (const name of ["Srinagar", "Leh", "Skardu", "Sokhumi", "Ts'khinvali"]) expect([name, find(every, name)[0].disputed]).toEqual([name, true]);
  expect(find(every, "Jerusalem").filter((p) => p.kind !== "airport").map((p) => p.kind)).toEqual(["disputed"]);
});

test("the same airport is offered once", () => {
  const lines = offer(stops(data, (c) => c), "kyoto", 40, everywhere(data, { JPN: "Japan" }), data).map((s) => s.text);
  expect(new Set(lines).size).toBe(lines.length);
});

test("a country is found by its everyday name", () => {
  expect(first("turkey")).toBe("country Turkiye TUR");
  expect(first("south korea")).toBe("country Korea, Rep. KOR");
  expect(first("Indonesia")).toBe("country Indonesia IDN");
});

test("the middle of a word is no match, and a place is listed once", () => {
  expect(find(all, "alikpap")).toEqual([]);
  expect(find(all, "zzz")).toEqual([]);
  expect(find(all, "")).toEqual([]);
  expect(find(all, "Mumbai").filter((p) => p.kind !== "airport").length).toBe(1);
  expect(find(all, "Mumbai")[0].people).toBeGreaterThan(1e7);
});

test("a chosen place can be found again from the web address", () => {
  const bali = find(all, "bali")[0];
  expect(placeAt(all, "IDN", bali.id)).toBe(bali);
  expect(placeAt(all, "THA", bali.id)).toBeUndefined();
  expect(placeAt(all, "IDN", "nonsense")).toBeUndefined();
  expect(new Set(all.map((p) => p.iso3 + p.id)).size).toBe(all.length);
});

test("a region knows the places in it, and a town knows its region", () => {
  const bali = find(all, "bali")[0];
  const names = inside(all, bali).map((p) => p.name);
  expect(names[0]).toBe("Denpasar");
  expect(names).toEqual(expect.arrayContaining(["Ubud", "Canggu", "Sanur"]));
  expect(find(all, "ubud")[0].region).toBe("Bali");
});

test("the nearest airports come first, and none is offered from very far away", () => {
  const near = airportsNear(data, find(all, "canggu")[0]);
  expect(near[0].code).toBe("DPS");
  expect(near[0].km).toBeLessThan(25);
  expect(near.length).toBeLessThanOrEqual(3);
  expect(near.every((a) => a.km <= 200)).toBe(true);
});

test("a line is quoted only when it names the place as a whole word", () => {
  const lines = ["Rides in Bali cost more.", "Balikpapan is a port.", "Read the rules in Balinese temples.", "Do not surf at BALI."];
  expect(mentions(["Bali"], lines, (l) => l)).toEqual([lines[0], lines[3]]);
  expect(mentions([], lines, (l) => l)).toEqual([]);
});

test("the distance box offers the airport of an island, and understands the chosen line", () => {
  const list = stops(data, (c) => NAMES[c] ?? c);
  const lines = offer(list, "Bali", 40, all, data).map((s) => s.text);
  expect(lines[0]).toMatch(/^Bali: .*\(DPS\)$/);
  expect(meant(list, lines[0])?.code).toBe("DPS");
  expect(offer(list, "boracay", 40, all, data)[0].code).toBe("MPH");
});

test("whole words come first in the list of one country", () => {
  expect(names("IDN", "bali")[0]).not.toBe("Balikpapan");
});
