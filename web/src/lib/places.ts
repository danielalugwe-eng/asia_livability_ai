// Cities, regions, islands and airports, read from the short rows in places.json.
import type { Places } from "./data";
import { kilometres } from "./distance";

export interface City { kind: "city"; id: string; name: string; lat: number; lon: number; people: number; region?: string }
export interface Airport { kind: "airport"; id: string; name: string; town: string; lat: number; lon: number }
export type Spot = City | Airport;

export function placesOf(data: Places, iso3: string): Spot[] {
  return [
    ...(data.cities[iso3] ?? []).map(([name, lat, lon, people, at], i): City =>
      ({ kind: "city", id: `city-${i}`, name, lat, lon, people, region: at === null ? undefined : data.areas[iso3]?.[at]?.[0] })),
    ...(data.airports[iso3] ?? []).map(([code, name, town, lat, lon]): Airport => ({ kind: "airport", id: code, name, town, lat, lon })),
  ];
}

const LETTERS: Record<string, string> = { ı: "i", ə: "a", đ: "d", ø: "o", ł: "l" };
export const plain = (text: string) => text.normalize("NFD").replace(/\p{M}|['’‘`ʻʼ]/gu, "").toLowerCase()
  .replace(/[ıəđøł]/g, (c) => LETTERS[c]).replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** 0 the whole name, 1 whole words of it, 2 the start of the name, 3 the start of a later word, 4 none. */
function fit(name: string, wanted: string): number {
  const at = ` ${plain(name)} `;
  if (at === ` ${wanted} `) return 0;
  if (at.includes(` ${wanted} `)) return 1;
  return at.startsWith(` ${wanted}`) ? 2 : at.includes(` ${wanted}`) ? 3 : 4;
}

/** Accents and capitals do not matter. An airport is also found by its town or code, a city by its region. */
export function search(spots: Spot[], text: string): Spot[] {
  const wanted = plain(text);
  if (!wanted) return spots;
  const best = (s: Spot) => Math.min(fit(s.name, wanted), ...(s.kind === "airport" ? [fit(s.town, wanted), fit(s.id, wanted)] : s.region ? [fit(s.region, wanted) + 1] : []));
  return spots.map((s) => ({ s, at: best(s) })).filter(({ at }) => at < 4).sort((a, b) => a.at - b.at).map(({ s }) => s);
}

export type PlaceKind = "country" | "island" | "region" | "disputed" | "city" | "town" | "area" | "airport";
export interface Place {
  id: string; kind: PlaceKind; iso3: string; name: string; lat: number; lon: number;
  /** Its own place in the areas of the country, and the region it lies in. */
  own?: number; at?: number; region?: string; disputed?: boolean; other: string[]; people?: number;
}

/** The names people use for a country, where the official list has another. */
const EVERYDAY: Record<string, string[]> = {
  KOR: ["South Korea"], PRK: ["North Korea", "DPRK"], LAO: ["Laos"], VNM: ["Vietnam"], TUR: ["Turkey", "Türkiye"], IRN: ["Iran"],
  SYR: ["Syria"], YEM: ["Yemen"], PSE: ["Palestine", "Gaza"], ARE: ["UAE", "Emirates"], MMR: ["Burma"], KGZ: ["Kyrgyzstan"],
  BRN: ["Brunei"], TLS: ["East Timor"], CHN: ["PRC"],
};
/** A town in disputed land whose region our source does not keep apart. */
const CONTESTED = new Set(["GEO:Ts'khinvali"]);
export const ORDER: PlaceKind[] = ["country", "island", "region", "disputed", "city", "town", "area", "airport"];

/** Everything with a name, in all countries. A town that is in both lists is kept once. */
export function everywhere(data: Places, countries: Record<string, string>): Place[] {
  const all: Place[] = Object.entries(countries).map(([iso3, name]) => ({ id: "country", kind: "country", iso3, name, lat: 0, lon: 0, other: EVERYDAY[iso3] ?? [] }));
  for (const iso3 of Object.keys(data.cities)) {
    const areas = data.areas[iso3] ?? [];
    const inRegion = (at: number | null) => (at === null ? {} : { at, region: areas[at][0], ...(areas[at][1] === "disputed" && { disputed: true }) });
    const mine = areas.map(([name, kind, lat, lon, at, other], own): Place => ({ id: `${kind}:${name}`, kind, iso3, name, lat, lon, own, ...inRegion(at), other }));
    const known = new Map(mine.filter((p) => p.at !== undefined || p.kind === "city" || p.name === "Jerusalem").map((p) => [plain(p.name), p]));
    const used = new Set(mine.map((p) => p.id));
    for (const [name, lat, lon, people, at] of data.cities[iso3]) {
      const same = known.get(plain(name));
      if (same && same.kind !== "island" && kilometres([lat, lon], [same.lat, same.lon]) < 30) { same.people ??= people; continue; }
      const id = used.has(`city:${name}`) ? `city:${name} ${lat},${lon}` : `city:${name}`;
      used.add(id);
      mine.push({ id, kind: "city", iso3, name, lat, lon, ...inRegion(at), ...(CONTESTED.has(`${iso3}:${name}`) && { disputed: true }), other: [], people });
    }
    for (const [code, name, town, lat, lon] of data.airports[iso3] ?? []) mine.push({ id: `airport:${code}`, kind: "airport", iso3, name, lat, lon, other: [code, town] });
    all.push(...mine);
  }
  return all;
}

/** What a reader may mean, the best first. The middle of a word never counts: "Bali" is not Balikpapan. */
export function find(all: Place[], text: string, most = 8): Place[] {
  const words = plain(text).split(" ");
  const whole = named(all, words.join(" "));
  if (words.length < 2 || whole.some((p) => p.kind !== "airport")) return whole.slice(0, most);
  // "Bali, Indonesia", "Goa India" and "Phuket island": the last words only say where or what it is.
  const countries = new Map(all.filter((p) => p.kind === "country").map((p) => [p.iso3, [p.name, ...p.other]]));
  for (let cut = words.length - 1; cut > 0; cut--) {
    const rest = words.slice(cut).filter((w) => !WHAT.has(w));
    const found = named(all, words.slice(0, cut).join(" "), 2)
      .filter((p) => p.kind !== "country" && rest.every((w) => ` ${plain([p.region ?? "", ...(countries.get(p.iso3) ?? [])].join(" "))} `.includes(` ${w} `)));
    if (found.length) return [...found, ...whole.filter((p) => !found.includes(p))].slice(0, most);
  }
  return whole.slice(0, most);
}

/** "Ho Chi Minh City", "Phuket island" and "Lam Dong province" without their last word. */
export const stripKind = (text: string): string => {
  const words = plain(text).split(" ");
  while (words.length > 1 && WHAT.has(words.at(-1)!)) words.pop();
  return words.join(" ");
};

const WHAT = new Set(["island", "islands", "city", "town", "province", "region", "state", "beach"]);

function named(all: Place[], wanted: string, below = 4): Place[] {
  if (wanted.length < 2) return [];
  return all
    .map((p) => ({ p, at: Math.min(fit(p.name, wanted), ...p.other.map((o) => (fit(o, wanted) === 0 ? 0.5 : fit(o, wanted) + 0.5))) }))
    .filter(({ p, at }) => at < below && (p.kind !== "airport" || at < 2))
    .sort((a, b) => a.at - b.at || ORDER.indexOf(a.p.kind) - ORDER.indexOf(b.p.kind) || (b.p.people ?? 0) - (a.p.people ?? 0))
    .map(({ p }) => p);
}

export const placeAt = (all: Place[], iso3: string, id: string | null) => all.find((p) => p.iso3 === iso3 && p.id === id && p.kind !== "country");

/** Towns and cities in a region: its largest, then the famous ones people ask for, then the rest by size. */
export function inside(all: Place[], region: Place): Place[] {
  if (region.own === undefined) return [];
  const [largest, ...rest] = all.filter((p) => p.iso3 === region.iso3 && p.at === region.own && p !== region).sort((a, b) => (b.people ?? 0) - (a.people ?? 0));
  const famous = (p: Place) => p.own !== undefined;
  return largest ? [largest, ...rest.filter(famous), ...rest.filter((p) => !famous(p))] : [];
}

const NEAR = 200; // kilometres
export function airportsNear(data: Places, place: Place, most = 3) {
  return (data.airports[place.iso3] ?? [])
    .map(([code, name, town, lat, lon]) => ({ code, name, town, km: kilometres([place.lat, place.lon], [lat, lon]) }))
    .filter((a) => a.km <= NEAR).sort((a, b) => a.km - b.km).slice(0, most);
}

/** The lines that name a place, as whole words. */
export function mentions<T>(names: string[], lines: T[], textOf: (line: T) => string): T[] {
  const wanted = names.map(plain).filter(Boolean);
  return lines.filter((line) => { const text = ` ${plain(textOf(line))} `; return wanted.some((n) => text.includes(` ${n} `)); });
}

/** Two honest digits: city populations differ from source to source. */
export const people = (n: number) => (n > 0 ? `about ${Number(n.toPrecision(2)).toLocaleString("en")} people` : "population not known");

export interface Stop { code: string; text: string; at: [number, number] }
const isShort = (text: string) => /^\p{L}{3}$/u.test(text);

/** Every airport a reader can measure from, with its town and country in words. */
export function stops(data: Places, nameOf: (iso3: string) => string): Stop[] {
  const abroad = new Intl.DisplayNames("en", { type: "region" });
  const stop = (code: string, name: string, town: string, at: [number, number], country: string): Stop =>
    ({ code, at, text: `${town && !plain(name).includes(plain(town)) ? `${town}, ` : ""}${name}, ${country} (${code})` });
  const all = [
    ...Object.entries(data.airports).flatMap(([iso3, rows]) => rows.map(([code, name, town, lat, lon]) => stop(code, name, town, [lat, lon], nameOf(iso3)))),
    ...data.elsewhere.map(([code, name, town, lat, lon, country]) => stop(code, name, town, [lat, lon], abroad.of(country) ?? country)),
  ].sort((a, b) => a.text.localeCompare(b.text));
  const airports = [...Object.values(data.airports).flat(), ...data.elsewhere];
  const names = [...Object.values(data.cities).flat().map(([name]) => name), ...airports.flatMap(([, name, town]) => [name.split(" ")[0], town])];
  shortNames.set(all, new Set(names.map(plain).filter(isShort)));
  return all;
}

/** The lines to offer while someone types. All of them at once would make the page slow. */
export function offer(all: Stop[], text: string, most = 40, named: Place[] = [], data?: Places): Stop[] {
  const wanted = plain(text);
  if (wanted.length < 2) return [];
  const first = all.filter((s) => s.code.toLowerCase() === wanted);
  const found = all.filter((s) => !first.includes(s)).map((s) => ({ s, at: fit(s.text, wanted) })).filter(({ at }) => at < 4);
  const whole = found.filter(({ at }) => at < 2).map(({ s }) => s);
  // An island or a small town has no airport of its own name, so its nearest airports are offered under its name.
  const near = !data ? [] : find(named, text, 3).filter((p) => !["country", "airport"].includes(p.kind)).flatMap((p) =>
    airportsNear(data, p, 2).map(({ code }) => all.find((s) => s.code === code)!).filter((s) => !whole.includes(s)).map((s) => ({ ...s, text: `${p.name}: ${s.text}` })));
  const lines = [...first, ...whole, ...near, ...found.filter(({ at }) => at >= 2).map(({ s }) => s)];
  return [...new Map(lines.map((s) => [s.text, s])).values()].slice(0, most);
}

/** Names of three letters, such as Goa and Ise. In small letters they mean the place, not a code. */
const shortNames = new WeakMap<Stop[], Set<string>>();

/** The airport a typed text means: a line from the list, or a code of three letters. */
export function meant(all: Stop[], text: string): Stop | undefined {
  const typed = text.trim();
  const code = /\(([A-Z0-9]{3})\)$/.exec(typed)?.[1] ?? (typed.length === 3 ? typed.toUpperCase() : null);
  if (typed.length === 3 && typed !== code && shortNames.get(all)?.has(plain(typed))) return undefined;
  return all.find((s) => s.code === code);
}
