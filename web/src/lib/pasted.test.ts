import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import type { Care, Places } from "./data";
import { reader } from "./pasted";
import { everywhere, mentions } from "./places";
import { touched, TOUCHED } from "./warned";
import { adviceLevel } from "./care";

const at = (name: string) => JSON.parse(readFileSync(new URL(`../../public/data/${name}`, import.meta.url), "utf-8"));
const all = everywhere(at("places.json") as Places, at("manifest.json").countries);
const { read, others } = reader(all);
const got = (text: string) => read(text).found.map(({ place }) => `${place.name} ${place.iso3}`);
const asked = (text: string) => read(text).asked.map((a) => a.typed);

describe("a pasted list", () => {
  test.each([
    ["Here are some ideas:\n1. **Da Lat, Vietnam** – cool hills\n2. Chiang Mai (Thailand)\n- Bandung: big city\n\n* George Town", ["Da Lat VNM", "Chiang Mai THA", "Bandung IDN", "George Town MYS"]],
    ["Da Lat, Vietnam, Bandung and Ubud", ["Da Lat VNM", "Bandung IDN", "Ubud IDN"]],
    ["Kuala Lumpur, Singapore, Bangkok", ["Kuala Lumpur MYS", "Singapore SGP", "Bangkok THA"]],
    ["Da Lat, Chiang Mai, Bandung\nKunming, Tbilisi", ["Da Lat VNM", "Chiang Mai THA", "Bandung IDN", "Kunming CHN", "Tbilisi GEO"]],
    ["Vietnam: Da Lat, Hoi An\nThailand: Pai, Chiang Mai", ["Da Lat VNM", "Hoi An VNM", "Pai THA", "Chiang Mai THA"]],
    ["Day 1: Bangkok\nBest for families: Penang", ["Bangkok THA", "Penang MYS"]],
    ["Bangkok, Chiang Mai & Phuket", ["Bangkok THA", "Chiang Mai THA", "Phuket THA"]],
    ["Da Lat / Hoi An", ["Da Lat VNM", "Hoi An VNM"]],
    ["1.Da Lat\n#2 Hoi An\n3️⃣ Ubud\n(4) Pai", ["Da Lat VNM", "Hoi An VNM", "Ubud IDN", "Pai THA"]],
    ["1. Da Lat, Vietnam 2. Chiang Mai, Thailand 3. Ubud", ["Da Lat VNM", "Chiang Mai THA", "Ubud IDN"]],
    ["🇻🇳 Hội An\n🏝️ Phú Quốc\n[Kyoto](https://example.org), Japan", ["Hoi An VNM", "Phu Quoc VNM", "Kyoto JPN"]],
    ["Hyderabad (Pakistan)\nKochi (India)\nSuzhou (Anhui)", ["Hyderabad PAK", "Kochi IND", "Suzhou CHN"]],
    ["Hyderabad – Pakistan", ["Hyderabad PAK"]],
    ["Kochi - Kerala, India", ["Kochi IND"]],
    ["Phuket island\nHo Chi Minh\nMarawi\nDalat\nBali", ["Phuket THA", "Ho Chi Minh City VNM", "Marawi City PHL", "Da Lat VNM", "Bali IDN"]],
    ["Ubud, Bali, Bangkok", ["Ubud IDN", "Bangkok THA"]],
    ["Ubud\nubud\nUbud, Indonesia", ["Ubud IDN"]],
  ])("%s", (text, names) => {
    expect(got(text)).toEqual(names);
    expect(read(text).countries).toEqual([]);
  });

  test("Suzhou in Anhui is not Suzhou in Jiangsu", () => {
    expect(read("Suzhou (Anhui)").found[0].place.region).toBe("Anhui");
  });
  test.each(["Tripoli (Libya)", "Tripoli, Libya", "Valencia (Spain)", "Toledo – Spain", "Santiago (Chile)", "San Fernando, La Union", "Hyderabad (Vietnam)"])("%s is never another place of that name", (text) => {
    expect(got(text)).toEqual([]);
    expect(read(text).asked.length + read(text).countries.length).toBeGreaterThan(0);
  });
  test.each(["Sur", "JB", "KL", "Man", "Mandi", "Bira", "No", "Izu", "Zzyzx", "Paris"])("%s is asked back, not guessed", (name) => {
    expect(got(name)).toEqual([]);
    expect(asked(name)).toEqual([name]);
  });
  test("a whole country is said so, and headings take no room", () => {
    const out = read("Vietnam\nDa Lat\nHoi An\nHue\nThailand\nChiang Mai\nPai\nIndonesia\nUbud\nBandung\nMalaysia\nPenang\nIpoh");
    expect(out.found).toHaveLength(9);
    expect(out.countries).toEqual(["Vietnam", "Thailand", "Indonesia", "Malaysia"]);
  });
  test("a city wins over a country of the same name", () => expect(read("Singapore").found[0].place.kind).not.toBe("country"));
  test("offers another place of the same name, but not the region around it", () => {
    expect(others(read("Kabul").found[0].place)).toEqual([]);
    expect(others(read("Hyderabad").found[0].place).map((p) => p.iso3)).toEqual(["PAK"]);
  });
});

describe("places the travel advice may cover", () => {
  const care = at("care.json") as Care;
  const covered = (name: string) => { const p = read(name).found[0].place; return touched(p, care.countries[p.iso3].stay_out); };
  test.each(["Gaza", "Peshawar", "Srinagar", "Imphal", "Marawi", "Davao", "Taunggyi", "Mandalay", "Beirut", "Tyre", "Hat Yai", "Kilis", "Larkana", "Abkhazia"])("%s", (name) => expect(covered(name)).toBe(true));
  test.each(["Bangkok", "Lahore", "Yangon", "Siargao", "Camiguin", "Cebu", "Kuala Lumpur", "Mumbai", "Tel Aviv", "Istanbul", "Phnom Penh"])("not %s", (name) => expect(covered(name)).toBe(false));
  test("every country with advice for some parts is in the hand-read list, with names that exist", () => {
    const partly = Object.entries(care.countries).filter(([, c]) => adviceLevel(c.stay_out).mark === "some").map(([iso3]) => iso3).sort();
    expect(Object.keys(TOUCHED).sort()).toEqual(partly);
    for (const iso3 of partly) expect(all.some((p) => p.iso3 === iso3 && mentions(TOUCHED[iso3], [p], (q) => `${q.name} ${q.region ?? ""}`).length) || iso3 === "BGD" || iso3 === "MYS").toBe(true);
  });
});
