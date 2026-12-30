// The currency calculator: from any currency to any other, through the US dollar.
import type { Core } from "./data";
import { nameOf } from "./view";

export interface Coin { code: string; name: string; /** For 1 US dollar. */ rate: number | null; where: string[]; notes: string[]; popular: boolean }

/** The popular ones first, then the currencies of the 47 countries by name. Two countries can share one. */
export function coins(core: Core): Coin[] {
  if (!core.money) return [];
  const found = new Map<string, Coin>([["USD", { code: "USD", name: "United States dollar", rate: 1, where: [], notes: [], popular: true }]]);
  for (const { code, name, rate } of core.money.popular) found.set(code, { code, name, rate, where: [], notes: [], popular: true });
  for (const row of core.money.countries) {
    const coin = found.get(row.code) ?? { code: row.code, name: row.currency, rate: row.rate, where: [], notes: [], popular: false };
    coin.where.push(nameOf(core, row.iso3));
    if (row.note && !coin.popular && !coin.notes.includes(row.note)) coin.notes.push(row.note);
    found.set(row.code, coin);
  }
  const all = [...found.values()];
  return [...all.filter((c) => c.popular), ...all.filter((c) => !c.popular).sort((a, b) => a.name.localeCompare(b.name))];
}

/** Null when one of the two has no reliable rate. */
export const convert = (value: number, from: Coin, to: Coin): number | null =>
  from.code === to.code ? value : from.rate === null || to.rate === null ? null : (value / from.rate) * to.rate;

/** Seven round amounts to keep in mind. The first is worth about half a dollar or more. */
export function rule(from: Coin, to: Coin): number[] {
  if (from.rate === null || to.rate === null) return [];
  const first = Math.max(1, 10 ** Math.round(Math.log10(from.rate)));
  return [1, 2, 5, 10, 20, 50, 100].map((n) => n * first);
}
