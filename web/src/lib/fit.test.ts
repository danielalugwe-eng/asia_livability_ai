import { beforeAll, describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import type { Care, Climate, Core, Places } from "./data";
import { cost, find, group, judge, limitsFrom, pack, unpack, verdict, type Limits, type Shelf } from "./fit";
import { reader } from "./pasted";
import { everywhere } from "./places";

const at = (name: string) => JSON.parse(readFileSync(new URL(`../../public/data/${name}`, import.meta.url), "utf-8"));
const core = { manifest: at("manifest.json"), money: at("money.json") } as Core;
const places = at("places.json") as Places;
const all = everywhere(places, core.manifest.countries!);
const climate = Object.fromEntries(Object.keys(places.cities).map((iso3) => [iso3, at(`climate/${iso3}.json`) as Climate]));
const shelf: Shelf = { core, places, climate, care: at("care.json") as Care };
const mild: Limits = { low: 15, high: 24, from: 0, to: 11, km: 60, price: 50 };
const { read } = reader(all);
const place = (name: string) => read(name).found[0].place;
const check = (name: string, limits = mild) => judge(shelf, place(name), limits);
const part = (name: string, id: string, limits = mild) => check(name, limits).parts.find((p) => p.id === id)!;

describe("check my places", () => {
  test("repeats the ten places of the strategist", () => {
    const states = Object.fromEntries(["Da Lat", "Bandung", "Chiang Mai", "Ubud", "Kandy", "Baguio", "Kunming", "Pokhara", "Tbilisi"].map((n) => [n, check(n).state]));
    expect(states).toEqual({ "Da Lat": "yes", Bandung: "yes", "Chiang Mai": "no", Ubud: "no", Kandy: "no", Baguio: "no", Kunming: "no", Pokhara: "no", Tbilisi: "no" });
  });
  test("gives the reason in words", () => {
    expect(part("Da Lat", "warm").text).toMatch(/^1\d to 2\d°C/);
    expect(part("Kunming", "warm").text).toMatch(/too cold/);
    expect(part("Ubud", "warm").text).toMatch(/too warm/);
    expect(part("Baguio", "airport").text).toMatch(/13\d km|140 km/);
    expect(part("Baguio", "airport").state).toBe("no");
  });
  test("one or two degrees outside is close, not a no", () => {
    expect(part("Da Lat", "warm", { ...mild, low: 16 }).state).toBe("close");
    expect(part("Da Lat", "warm", { ...mild, low: 20 }).state).toBe("no");
  });
  test("looks only at the chosen months, also over the new year", () => {
    const winter = { ...mild, from: 10, to: 2, low: 18 };
    expect(part("Haikou", "warm", winter).state).toBe("yes");
    expect(part("Haikou", "warm", { ...winter, from: 5, to: 7 }).state).toBe("no");
  });
  test("a missing figure is never a yes", () => {
    const java = all.find((p) => p.iso3 === "IDN" && p.name === "Java")!;
    expect(judge(shelf, java, mild).state).not.toBe("yes");
    expect(judge({ ...shelf, climate: { ...climate, VNM: null } }, place("Da Lat"), mild).state).toBe("unknown");
    expect(judge({ ...shelf, core: { ...core, money: null } as Core }, place("Da Lat"), mild).state).toBe("unknown");
  });
  test("a limit that is switched off is not judged", () => {
    expect(judge(shelf, place("Baguio"), { ...mild, km: null, price: null }).parts.map((p) => p.id)).toEqual(["warm"]);
  });
  test("a place in a country with a warning never simply passes", () => {
    const lahore = check("Lahore", { ...mild, low: 0, high: 40 });
    expect(verdict(lahore)).toMatchObject({ mark: "read", text: "Within your limits, but read the travel advice first" });
    expect(lahore.care!.lines.length).toBeGreaterThan(0);
    for (const name of ["Marawi", "Gaza", "Peshawar", "Srinagar", "Imphal"]) {
      const { mark, text } = verdict(check(name, { ...mild, low: null, high: null, km: null, price: null }));
      expect([mark, text.startsWith("The travel advice warns")]).toEqual(["stop", true]);
    }
    expect(verdict(check("Kabul", { ...mild, low: -30, high: 40, km: null, price: null }))).toMatchObject({ mark: "stop" });
    expect(verdict(check("Bandung")).mark).toBe("yes");
    expect(verdict(judge({ ...shelf, care: null }, place("Bandung"), mild)).mark).toBe("read");
  });
});

test("a list survives the web address", () => {
  const list = ["Da Lat", "Ubud", "Singapore"].map(place);
  expect(unpack(all, pack(list))).toEqual(list);
  expect(unpack(all, "XXX~city:Nowhere|IDN|")).toEqual([]);
});

describe("find places that fit", () => {
  let found: ReturnType<typeof find>;
  beforeAll(() => { found = find(shelf, all, mild, 100_000); });
  test("finds the mild cities, and leaves out whole countries with a warning", () => {
    const names = found.fits.map((r) => r.place.name);
    for (const name of ["Bandung", "Da Lat", "Bukittinggi"]) expect(names).toContain(name);
    for (const name of ["Banjar", "Marawi City", "Taunggyi"]) expect(names).not.toContain(name);
    expect(found.left).toBeGreaterThan(0);
    expect(found.fits.every((r) => r.state === "yes" && verdict(r).mark !== "stop" && !r.place.disputed)).toBe(true);
    const wide = find(shelf, all, { ...mild, low: null, high: null }, 100_000).fits.map((r) => r.care!.lines.length > 0);
    expect(wide.lastIndexOf(false)).toBeLessThan(wide.indexOf(true));
  });
  test("a place without a known population is named apart, not lost", () => {
    expect(found.unsized.map((r) => r.place.name)).toContain("Cameron Highlands");
    expect(find(shelf, all, mild, 0).unsized).toEqual([]);
  });
  test("neighbours stand together under the largest", () => {
    const groups = group(found.fits);
    expect(groups.length).toBeLessThan(found.fits.length);
    expect(groups.flat()).toHaveLength(found.fits.length);
    expect(groups.find((g) => g[0].place.name === "Bandung")!.length).toBeGreaterThan(1);
  });
  test("says what each limit costs", () => {
    const more = cost(shelf, all, mild, 100_000);
    expect(more.map((m) => m.id)).toEqual(["warm", "airport", "price"]);
    expect(more.every((m) => m.count >= found.fits.length)).toBe(true);
  });
});

test("limits from a strange address fall back to the usual ones", () => {
  const read = (q: string) => limitsFrom(new URLSearchParams(q));
  expect(read("")).toEqual({ low: 15, high: 24, from: 0, to: 11, km: 60, price: null });
  expect(read("lo=any&hi=28&m=11-3&km=any&max=50")).toEqual({ low: null, high: 28, from: 10, to: 2, km: null, price: 50 });
  expect(read("lo=999&hi=x&m=0-13&km=-1&max=1")).toEqual(read(""));
});

