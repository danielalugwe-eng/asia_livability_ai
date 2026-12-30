// "Find my three": the best matches for a reader's own weights, with reasons on both sides.
import type { Core } from "./data";
import { withoutCrime } from "./indicators";
import { basket, moneyOf, recent } from "./money";
import { PILLARS, PILLAR_LABELS, rankRows, type Weights } from "./score";
import { nameOf } from "./view";

export interface Reasons { iso3: string; overall: number | null; rank: number | null; good: string[]; bad: string[]; gaps: string[] }
export interface Suggestion extends Reasons { overall: number; rank: number }
export interface Wish { limit?: number | null; without?: string[] }

export const WARNING = "This is a starting list, not advice. The score does not know about wars, visas, jobs or how the law would treat you, and a country average hides big differences between cities. Check your government’s travel advice before you decide.";
const FAST_RISE = 10; // percent a year

const newest = (core: Core, weights: Weights) => rankRows(core.scores.filter((r) => r.year === core.manifest.latest_year), weights);
const pricesOf = (core: Core, iso3: string) => {
  const prices = moneyOf(core, iso3)?.prices;
  return prices && recent(core, prices.year) ? prices : null;
};
const priceOf = (core: Core, iso3: string) => pricesOf(core, iso3)?.value ?? null;

/** What the figures say for and against one country, and what is missing. */
export function reasons(core: Core, weights: Weights, iso3: string): Reasons {
  const rows = newest(core, weights);
  const row = rows.find((r) => r.iso3 === iso3)!;
  const known = rows.map((r) => priceOf(core, r.iso3)).filter((v) => v !== null).sort((a, b) => a - b);
  const usual = known[Math.floor(known.length / 2)] ?? 0;

  const topics = PILLARS.flatMap((p) => {
    const value = row.pillars[p];
    if (value === null) return [];
    const all = rows.map((r) => r.pillars[p]).filter((v) => v !== null);
    const place = 1 + all.filter((v) => v > value).length;
    return [{ p, share: place / all.length, text: `${PILLAR_LABELS[p]}: ${value.toFixed(1)} out of 100, rank ${place} of ${all.length}` }];
  }).sort((a, b) => a.share - b.share);
  const strong = topics.filter((t) => t.share <= 1 / 3 && weights[t.p] > 0).sort((a, b) => weights[b.p] - weights[a.p]).slice(0, 3);
  const weak = topics.filter((t) => t.share > 1 / 2).reverse().slice(0, 2);
  const best = topics.find((t) => !weak.includes(t));
  const worst = topics.findLast((t) => !strong.includes(t) && (strong.length > 0 || t !== best));
  const good = strong.length ? strong.map((t) => t.text) : best ? [`${best.share > 1 / 2 ? "No topic is in the better half. Closest" : "Best rank"}: ${best.text}`] : [];
  const bad = weak.length ? weak.map((t) => t.text) : worst ? [`Lowest rank: ${worst.text}`] : [];
  const gaps = PILLARS.filter((p) => row.pillars[p] === null).map((p) => `No score for ${PILLAR_LABELS[p].toLowerCase()}`);

  const money = moneyOf(core, iso3);
  if (withoutCrime(core).includes(iso3)) gaps.push("No recent crime figure, so safety and infrastructure shows only electricity and internet access");

  const prices = pricesOf(core, iso3);
  if (prices) {
    const text = `what costs $100 in the US costs ${basket(money!)} (${prices.year}), against $${Math.round(usual)} in the middle country`;
    if (prices.value >= usual * 1.25) bad.push(`Dearer than most of this list: ${text}`);
    else if (prices.value <= usual * 0.8) good.push(`Cheaper than most of this list: ${text}`);
  } else gaps.push("No recent price level");
  if (money?.inflation && money.inflation.value >= FAST_RISE) bad.push(`Prices rose ${money.inflation.value}% in one year (${money.inflation.year})`);
  if (money?.note) gaps.push(money.note);
  const old = core.quality.omitted.filter((o) => o.iso3 === iso3);
  if (old.length) gaps.push(`Too old to count: ${old.map((o) => `${o.name} (${o.last_year})`).join(", ")}`);
  return { iso3, overall: row.overall, rank: row.rank, good, bad, gaps };
}

export function shortlist(core: Core, weights: Weights, { limit = null, without = [] }: Wish, size = 3) {
  const scored = newest(core, weights).filter((r) => r.overall !== null && !without.includes(r.iso3));
  const fits = scored.filter((r) => limit === null || (priceOf(core, r.iso3) ?? Infinity) <= limit);
  return {
    picks: fits.slice(0, size).map((r) => reasons(core, weights, r.iso3) as Suggestion),
    /** Countries that a price limit cannot judge. */
    noPrice: limit === null ? [] : scored.filter((r) => priceOf(core, r.iso3) === null).map((r) => r.iso3),
  };
}

/** The reader's own choices in words, so a printed list still makes sense later. */
export const choices = (weights: Weights, limit: number | null) =>
  `${PILLARS.map((p) => `${PILLAR_LABELS[p]} ${Math.round(weights[p] * 100)}`).join(", ")}. ${limit === null ? "No price limit" : `Price limit $${limit}, where the same costs $100 in the US`}.`;

export function asText(core: Core, picks: Suggestion[], chosen: string, link: string): string {
  const list = (title: string, items: string[]) => (items.length ? [`  ${title}:`, ...items.map((i) => `  - ${i}`)] : []);
  return [
    `My shortlist, Asia Livability. Scores for ${core.manifest.latest_year}, data built on ${core.manifest.build_date}`,
    `My choices: ${chosen}`,
    "",
    ...picks.flatMap((p, i) => [
      `${i + 1}. ${nameOf(core, p.iso3)}: ${p.overall.toFixed(1)} out of 100`,
      ...list("For", p.good), ...list("Against", p.bad), ...list("Missing", p.gaps), "",
    ]),
    WARNING,
    `Sources: World Bank, UNDP. ${link}`,
  ].join("\n");
}
