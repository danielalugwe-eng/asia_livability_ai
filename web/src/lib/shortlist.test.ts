import { expect, test } from "vitest";
import type { Core } from "./data";
import { DEFAULT_WEIGHTS, type Pillars } from "./score";
import { asText, choices, reasons, shortlist } from "./shortlist";

const row = (iso3: string, values: (number | null)[]) => {
  const [health, economy, education, environment, safety_infra] = values;
  return { iso3, year: 2025, pillars: { health, economy, education, environment, safety_infra } as Pillars, overall: null, rank: null };
};
const price = (iso3: string, value: number | null, inflation = 2) => ({
  iso3, code: "AAD", currency: "Dollar", also: [], note: null, rate: 1, food: null,
  prices: value === null ? null : { value, year: 2025 }, inflation: { value: inflation, year: 2025 },
});
const core = {
  manifest: { latest_year: 2025, countries: { AAA: "Aland", BBB: "Bland", CCC: "Cland", DDD: "Dland", EEE: "Eland", FFF: "Fland" } },
  scores: [
    row("AAA", [90, 90, 40, 90, 90]), row("BBB", [80, 80, 80, 80, 80]), row("CCC", [70, 70, 70, 70, 70]),
    row("DDD", [60, 60, 60, 60, 60]), row("EEE", [50, 50, 50, 50, null]), row("FFF", [99, null, null, 99, 99]),
  ],
  indicators: [],
  quality: { omitted: [{ iso3: "EEE", indicator: "X", name: "Hospital beds", last_year: 2012 }], rejected: [], jumps: [] },
  money: { checked: "2026-12-29", rates_date: "2026-12-28", popular: [], countries: [price("AAA", 90), price("BBB", 50, 34.9), price("CCC", 30), price("DDD", null), price("EEE", 20), price("FFF", 10)] },
} as unknown as Core;
const codes = (options = {}) => shortlist(core, DEFAULT_WEIGHTS, options).picks.map((p) => p.iso3);

test("the three highest scores come first, and a country without a score never appears", () => {
  expect(codes()).toEqual(["AAA", "BBB", "CCC"]);
});

test("the weights change the list", () => {
  const school = { health: 0, economy: 0, education: 1, environment: 0, safety_infra: 0 };
  expect(shortlist(core, school, {}).picks[0].iso3).toBe("BBB");
});

test("a price limit removes dearer countries, and names those without a price", () => {
  const found = shortlist(core, DEFAULT_WEIGHTS, { limit: 50 });
  expect(found.picks.map((p) => p.iso3)).toEqual(["BBB", "CCC", "EEE"]);
  expect(found.noPrice).toEqual(["DDD"]);
});

test("a country the reader turned down makes room for the next", () => {
  expect(codes({ without: ["AAA"] })).toEqual(["BBB", "CCC", "DDD"]);
});

test("every suggestion has a reason for and a reason against", () => {
  for (const p of shortlist(core, DEFAULT_WEIGHTS, {}).picks) {
    expect(p.good.length).toBeGreaterThan(0);
    expect(p.bad.length).toBeGreaterThan(0);
  }
});

test("reasons give the figure, the rank and the year", () => {
  const [a, b] = shortlist(core, DEFAULT_WEIGHTS, {}).picks;
  expect(a.good[0]).toBe("Health: 90.0 out of 100, rank 2 of 6");
  expect(a.bad.join()).toContain("Education: 40.0 out of 100, rank 5 of 5");
  expect(a.bad.join()).toContain("Dearer than most of this list: what costs $100 in the US costs $90 (2025), against $30 in the middle country");
  expect(b.bad.join()).toContain("Prices rose 34.9% in one year (2025)");
});

test("missing figures are named", () => {
  const e = shortlist(core, DEFAULT_WEIGHTS, { limit: 20 }).picks[0];
  expect(e.gaps).toContain("No score for safety and infrastructure");
  expect(e.gaps.join()).toContain("Hospital beds (2012)");
  expect(shortlist(core, DEFAULT_WEIGHTS, {}).picks[0].gaps.join()).toContain("No recent crime figure");
  expect(e.gaps.join()).not.toContain("No recent crime figure"); // it has no safety score at all
});

test("the text to copy carries the warning, the reasons and the date", () => {
  const text = asText(core, shortlist(core, DEFAULT_WEIGHTS, {}).picks, choices(DEFAULT_WEIGHTS, 50), "https://example.org/#/find");
  for (const part of ["Aland", "Against", "Health 30", "$50", "not advice", "2025", "https://example.org/#/find"]) expect(text).toContain(part);
});

test("any country can be explained from its figures, also one without a score", () => {
  expect(reasons(core, DEFAULT_WEIGHTS, "AAA")).toEqual(shortlist(core, DEFAULT_WEIGHTS, {}).picks[0]);
  const f = reasons(core, DEFAULT_WEIGHTS, "FFF");
  expect(f.overall).toBeNull();
  expect(f.good.join()).toContain("Health: 99.0 out of 100, rank 1 of 6");
  expect(f.gaps).toContain("No score for economy");
});

test("a country with no topic at all gets no invented reasons", () => {
  const bare = { ...core, scores: [...core.scores, row("GGG", [null, null, null, null, null])] } as Core;
  const g = reasons(bare, DEFAULT_WEIGHTS, "GGG");
  expect([g.good, g.bad]).toEqual([[], []]);
  expect(g.gaps).toContain("No score for health");
});

test("a topic from the lower half is never sold as a strength", () => {
  const poor = reasons(core, DEFAULT_WEIGHTS, "EEE");
  expect(poor.good[0]).toMatch(/^No topic is in the better half\. Closest: /);
  expect(reasons(core, DEFAULT_WEIGHTS, "CCC").good[0]).not.toMatch(/Best topic/);
});

test("a topic is never called both the best and the weakest", () => {
  for (const { iso3 } of core.scores) {
    const { good, bad } = reasons(core, DEFAULT_WEIGHTS, iso3);
    const topics = (list: string[]) => list.map((t) => t.replace(/^(Best rank|Lowest rank|No topic is in the better half. Closest): /, ""));
    expect(topics(good).filter((t) => topics(bad).includes(t))).toEqual([]);
  }
});

test("an old price is never a reason for a country, and never passes a price limit", () => {
  const aged = { ...core, money: { ...core.money!, countries: core.money!.countries.map((r) => (r.iso3 === "CCC" ? { ...r, prices: { value: 30, year: 2021 } } : r)) } } as Core;
  const c = reasons(aged, DEFAULT_WEIGHTS, "CCC");
  expect(c.good.join()).not.toContain("prices");
  expect(c.gaps).toContain("No recent price level");
  expect(shortlist(aged, DEFAULT_WEIGHTS, { limit: 50 }).noPrice).toEqual(["CCC", "DDD"]);
});
