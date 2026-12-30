// Check places against a reader's own limits. The same input always gives the same answer, with a reason for each part.
import type { Care, Climate, Core, Places } from "./data";
import { adviceLevel, isOld } from "./care";
import { MONTHS, weatherOf } from "./climate";
import { kilometres } from "./distance";
import { moneyOf, recent } from "./money";
import { airportsNear, type Place } from "./places";
import { touched } from "./warned";

export interface Limits { low: number | null; high: number | null; /** Months, 0 to 11. From November to March is 10 to 2. */ from: number; to: number; km: number | null; price: number | null }
export type State = "yes" | "close" | "no" | "unknown";
export interface Part { id: "warm" | "airport" | "price"; state: State; text: string }
export interface Shelf { core: Core; places: Places; climate: Record<string, Climate | null>; care: Care | null }
export interface Result {
  place: Place; parts: Part[]; state: State;
  /** Null when the warnings did not load. That must never look like "no warning". */
  care: { whole: boolean; /** A line of the advice may cover this very place. */ here: boolean; text: string; lines: Care["countries"][string]["stay_out"]; url: string } | null;
}

export const LOWS = [0, 5, 10, 15, 18, 20, 22], HIGHS = [18, 20, 22, 24, 26, 28, 30], KMS = [30, 60, 100, 150], PRICES = [30, 40, 50, 60, 80];
export const SIZES = [0, 20_000, 100_000, 500_000];
const CLOSE = { degrees: 2, times: 1.25 };
const TOGETHER = 60; // kilometres
export const MOST = 10; // places in one list

export function limitsFrom(params: URLSearchParams): Limits {
  const one = (name: string, of: number[], usual: number | null) => {
    const text = params.get(name);
    return text === "any" ? null : text !== null && of.includes(Number(text)) ? Number(text) : usual;
  };
  const [from, to] = /^([1-9]|1[0-2])-([1-9]|1[0-2])$/.exec(params.get("m") ?? "")?.slice(1).map((n) => Number(n) - 1) ?? [0, 11];
  return { low: one("lo", LOWS, 15), high: one("hi", HIGHS, 24), from, to, km: one("km", KMS, 60), price: one("max", PRICES, null) };
}

const monthsIn = ({ from, to }: Limits) => Array.from({ length: ((to - from + 12) % 12) + 1 }, (_, i) => (from + i) % 12);
export const allYear = ({ from, to }: Limits) => (to + 1) % 12 === from;

export function limitsInWords(limits: Limits): string {
  const { low, high, km, price } = limits;
  const warm = low === null && high === null ? null
    : `${low === null ? `at most ${high}°C` : high === null ? `at least ${low}°C` : `${low} to ${high}°C`} ${allYear(limits) ? "in every month" : limits.from === limits.to ? `in ${MONTHS[limits.from]}` : `from ${MONTHS[limits.from]} to ${MONTHS[limits.to]}`}`;
  const all = [warm, km && `an airport within ${km} km`, price && `what costs $100 in the US costs at most $${price}`].filter(Boolean);
  return all.length ? all.join(", ") : "no limits";
}

function warmth(shelf: Shelf, place: Place, limits: Limits): Part[] {
  const { low, high } = limits;
  if (low === null && high === null) return [];
  const here = weatherOf(shelf.climate[place.iso3], place);
  if (!here) return [{ id: "warm", state: "unknown", text: "We have no weather for this place" }];
  const months = monthsIn(limits);
  const warm = months.map((m) => here[0][m]);
  const cold = months.filter((m) => low !== null && here[0][m] < low), hot = months.filter((m) => high !== null && here[0][m] > high);
  const over = Math.max(0, ...warm.map((t) => Math.max(low === null ? 0 : low - t, high === null ? 0 : t - high)));
  const [min, max] = [Math.min(...warm), Math.max(...warm)];
  const count = (list: number[], word: string) => (list.length ? [`${word} in ${list.length === months.length ? "all" : `${list.length} of`} ${months.length} month${months.length > 1 ? "s" : ""}`] : []);
  const why = [...count(cold, "too cold"), ...count(hot, "too warm")].join(", ");
  return [{ id: "warm", state: over === 0 ? "yes" : over <= CLOSE.degrees ? "close" : "no", text: `${min === max ? min : `${min} to ${max}`}°C${why && `: ${why}`}` }];
}

function flight(shelf: Shelf, place: Place, { km }: Limits): Part[] {
  if (km === null) return [];
  const near = airportsNear(shelf.places, place, 1)[0];
  if (!near) return [{ id: "airport", state: "no", text: "No airport within 200 km in our list for this country" }];
  return [{ id: "airport", state: near.km <= km ? "yes" : near.km <= km * CLOSE.times ? "close" : "no", text: `${near.name} (${near.code}), ${near.km < 10 ? "less than 10" : `about ${Math.round(near.km)}`} km in a straight line` }];
}

function prices(shelf: Shelf, place: Place, { price }: Limits): Part[] {
  if (price === null) return [];
  const row = shelf.core.money && moneyOf(shelf.core, place.iso3)?.prices;
  if (!row || !recent(shelf.core, row.year)) return [{ id: "price", state: "unknown", text: "No recent price level for this country" }];
  return [{ id: "price", state: row.value <= price ? "yes" : row.value <= price * CLOSE.times ? "close" : "no", text: `What costs $100 in the US costs $${Math.round(row.value)} here, country average ${row.year}` }];
}

export function judge(shelf: Shelf, place: Place, limits: Limits): Result {
  const parts = [...warmth(shelf, place, limits), ...flight(shelf, place, limits), ...prices(shelf, place, limits)];
  const has = (state: State) => parts.some((p) => p.state === state);
  const here = shelf.care?.countries[place.iso3];
  const level = here && adviceLevel(here.stay_out);
  return {
    place, parts, state: has("no") ? "no" : has("unknown") ? "unknown" : has("close") ? "close" : "yes",
    care: here ? { whole: level!.mark === "whole", here: touched(place, here.stay_out), text: level!.text, lines: here.stay_out, url: here.advice_url } : null,
  };
}

export const isDisputed = (place: Place) => !!place.disputed || place.kind === "disputed";

/** What the figures of a wide place stand for. */
export const scope = (place: Place): string | null =>
  place.kind === "region" || place.kind === "disputed" ? "Judged by its largest town. Other parts, hills and coasts can be very different."
    : place.kind === "island" ? "The weather is estimated for the coast. Hills are cooler." : null;

/** What the page says first about a place. A warning always comes before a "yes". */
export function verdict({ state, care, place }: Result): { mark: "stop" | "read" | State; text: string } {
  if (care?.whole) return { mark: "stop", text: `Official advice: ${care.text}` };
  if (care?.here) return { mark: "stop", text: "The travel advice warns about this place or part of its region. Read it first" };
  const words = { yes: "Within your limits", close: "Close to your limits", no: "Outside your limits", unknown: "Not enough data" }[state];
  if (state === "no" || state === "unknown") return { mark: state, text: words };
  if (!care || care.lines.length || isDisputed(place)) return { mark: "read", text: `${words}, but read the travel advice first` };
  return { mark: state, text: words };
}

export const pack = (list: Place[]) => list.map((p) => `${p.iso3}~${p.id}`).join("|");
export const unpack = (all: Place[], text: string | null): Place[] =>
  [...new Set((text ?? "").split("|"))].flatMap((line) => all.filter((p) => p.kind !== "country" && `${p.iso3}~${p.id}` === line)).slice(0, MOST);

const KINDS = new Set(["city", "town", "island", "area"]);

/** Every city, town and island within the limits. Countries without a warning come first, then the largest.
    A place the advice may cover is only counted. Many small places have no population, so they are named apart. */
export function find(shelf: Shelf, all: Place[], limits: Limits, size: number): { fits: Result[]; left: number; unsized: Result[] } {
  const good = all.filter((p) => KINDS.has(p.kind) && (!p.people || p.people >= size)).map((p) => judge(shelf, p, limits)).filter((r) => r.state === "yes");
  const open = good.filter((r) => verdict(r).mark !== "stop" && !isDisputed(r.place));
  const warned = (r: Result) => Number(!r.care || r.care.lines.length > 0);
  open.sort((a, b) => warned(a) - warned(b) || (b.place.people ?? 0) - (a.place.people ?? 0));
  const sized = (r: Result) => size === 0 || !!r.place.people;
  return { fits: open.filter(sized), left: good.length - open.length, unsized: open.filter((r) => !sized(r)) };
}

/** A big city and its neighbours are one answer, not ten. */
export function group(fits: Result[]): Result[][] {
  const groups: Result[][] = [];
  for (const r of fits) {
    const near = groups.find(([head]) => head.place.iso3 === r.place.iso3 && kilometres([head.place.lat, head.place.lon], [r.place.lat, r.place.lon]) <= TOGETHER);
    near ? near.push(r) : groups.push([r]);
  }
  return groups;
}

/** How many places there would be without each limit. */
export function cost(shelf: Shelf, all: Place[], limits: Limits, size: number): { id: Part["id"]; count: number }[] {
  const without: [Part["id"], boolean, Partial<Limits>][] = [
    ["warm", limits.low !== null || limits.high !== null, { low: null, high: null }], ["airport", limits.km !== null, { km: null }], ["price", limits.price !== null, { price: null }],
  ];
  return without.filter(([, on]) => on).map(([id, , change]) => ({ id, count: find(shelf, all, { ...limits, ...change }, size).fits.length }));
}

export function asText(results: Result[], limits: Limits, shelf: Shelf, link: string): string {
  return [
    "My places, Asia Livability", `My limits: ${limitsInWords(limits)}`, "",
    ...results.flatMap((r, i) => [
      `${i + 1}. ${r.place.name}, ${shelf.core.manifest.countries?.[r.place.iso3] ?? r.place.iso3}: ${verdict(r).text}`,
      ...r.parts.map((p) => `  - ${p.text}`),
      ...[scope(r.place), isDisputed(r.place) ? "The status of this place is disputed." : null].filter(Boolean).map((line) => `  - ${line}`),
      ...(r.care?.lines.map((l) => `  - ${l.advice === "all" ? "Do not go" : "Only go if you must"}: ${l.where}`) ?? ["  - The travel advice did not load. Read the official page."]), "",
    ]),
    GAPS, ...(shelf.care && isOld(shelf.care.checked) ? [OLD] : []), `Sources: NASA POWER, OurAirports, GeoNames, World Bank, GOV.UK${shelf.care ? ` (advice read on ${shelf.care.checked})` : ""}. ${link}`,
  ].join("\n");
}

export const GAPS = "This checks only your limits. It does not know if you may live or work there, rents in the city, hospitals, schools, internet speed or how humid it is.";
export const OLD = "Our last check of the travel advice is more than 30 days old, so it may be out of date. Read the official page.";
