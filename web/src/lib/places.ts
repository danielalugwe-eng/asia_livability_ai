// Cities and airports, read from the short rows in places.json.
import type { Places } from "./data";

export interface City { kind: "city"; id: string; name: string; lat: number; lon: number; people: number }
export interface Airport { kind: "airport"; id: string; name: string; town: string; lat: number; lon: number }
export type Spot = City | Airport;

export function placesOf(data: Places, iso3: string): Spot[] {
  return [
    ...(data.cities[iso3] ?? []).map(([name, lat, lon, people], i): City => ({ kind: "city", id: `city-${i}`, name, lat, lon, people })),
    ...(data.airports[iso3] ?? []).map(([code, name, town, lat, lon]): Airport => ({ kind: "airport", id: code, name, town, lat, lon })),
  ];
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Accents and capitals do not matter. An airport is also found by its town or its code. */
export function search(spots: Spot[], text: string): Spot[] {
  const wanted = plain(text.trim());
  return wanted ? spots.filter((s) => plain(s.kind === "city" ? s.name : `${s.name} ${s.town} ${s.id}`).includes(wanted)) : spots;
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
export function offer(all: Stop[], text: string, most = 40): Stop[] {
  const wanted = plain(text.trim());
  if (wanted.length < 2) return [];
  const first = all.filter((s) => s.code.toLowerCase() === wanted);
  return [...first, ...all.filter((s) => !first.includes(s) && plain(s.text).includes(wanted))].slice(0, most);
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
