// "Find my three": the best matches for a reader's own weights, with reasons on both sides.
import type { Core } from "./data";
import { basket, moneyOf } from "./money";
import { PILLARS, PILLAR_LABELS, rankRows, type Weights } from "./score";
import { nameOf } from "./view";

export interface Suggestion { iso3: string; overall: number; rank: number; good: string[]; bad: string[]; gaps: string[] }
export interface Wish { limit?: number | null; without?: string[] }

export const WARNING = "This is a starting list, not advice. The score does not know about wars, visas, jobs or how the law would treat you, and a country average hides big differences between cities. Check your government’s travel advice before you decide.";
const FAST_RISE = 10; // percent a year

export function shortlist(core: Core, weights: Weights, { limit = null, without = [] }: Wish, size = 3) {
  const rows = rankRows(core.scores.filter((r) => r.year === core.manifest.latest_year), weights);
  const price = (iso3: string) => moneyOf(core, iso3)?.prices?.value ?? null;
  const scored = rows.filter((r) => r.overall !== null && !without.includes(r.iso3));
  const fits = scored.filter((r) => limit === null || (price(r.iso3) ?? Infinity) <= limit);
  const known = rows.map((r) => price(r.iso3)).filter((v) => v !== null).sort((a, b) => a - b);
  const usual = known[Math.floor(known.length / 2)] ?? 0;

  const explain = (row: (typeof rows)[number]): Suggestion => {
    const topics = PILLARS.flatMap((p) => {
      const value = row.pillars[p];
      if (value === null) return [];
      const all = rows.map((r) => r.pillars[p]).filter((v) => v !== null);
      const place = 1 + all.filter((v) => v > value).length;
      return [{ p, share: place / all.length, text: `${PILLAR_LABELS[p]}: ${value.toFixed(1)} out of 100, rank ${place} of ${all.length}` }];
    });
    const best = [...topics].sort((a, b) => a.share - b.share);
    const strong = topics.filter((t) => t.share <= 1 / 3 && weights[t.p] > 0).sort((a, b) => weights[b.p] - weights[a.p]).slice(0, 3);
    const weak = best.filter((t) => t.share > 1 / 2).reverse().slice(0, 2);
    const good = strong.length ? strong.map((t) => t.text) : [`Best topic: ${best[0].text}`];
    const bad = weak.length ? weak.map((t) => t.text) : [`Weakest topic: ${best.at(-1)!.text}`];
    const gaps = PILLARS.filter((p) => row.pillars[p] === null).map((p) => `No score for ${PILLAR_LABELS[p].toLowerCase()}`);

    const money = moneyOf(core, row.iso3);
    if (money?.prices) {
      const text = `what costs $100 in the US costs ${basket(money)} (${money.prices.year})`;
      if (money.prices.value >= usual * 1.25) bad.push(`High prices: ${text}`);
      else if (money.prices.value <= usual * 0.8) good.push(`Low prices: ${text}`);
    } else gaps.push("No recent price level");
    if (money?.inflation && money.inflation.value >= FAST_RISE) bad.push(`Prices rose ${money.inflation.value}% in one year (${money.inflation.year})`);
    if (money?.note) gaps.push(money.note);
    const old = core.quality.omitted.filter((o) => o.iso3 === row.iso3);
    if (old.length) gaps.push(`Too old to count: ${old.map((o) => `${o.name} (${o.last_year})`).join(", ")}`);
    return { iso3: row.iso3, overall: row.overall!, rank: row.rank!, good, bad, gaps };
  };
  return {
    picks: fits.slice(0, size).map(explain),
    /** Countries that a price limit cannot judge. */
    noPrice: limit === null ? [] : scored.filter((r) => price(r.iso3) === null).map((r) => r.iso3),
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
