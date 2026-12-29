// Choices kept in the web address, and the label every figure carries.
import { useSearchParams } from "react-router";
import type { Core } from "./data";
import { DEFAULT_WEIGHTS, PILLARS, type Weights } from "./score";

export function useChoices(core: Core) {
  const [params, setParams] = useSearchParams();
  const raw = params.get("w")?.split(",").map(Number);
  const valid = raw?.length === PILLARS.length && raw.every((n) => Number.isFinite(n) && n >= 0 && n <= 100);
  const weights = valid
    ? (Object.fromEntries(PILLARS.map((p, i) => [p, raw![i] / 100])) as Weights)
    : DEFAULT_WEIGHTS;
  const years = [...new Set(core.scores.map((r) => r.year))].sort((a, b) => a - b);
  const year = (name: string, fallback: number) => {
    const value = Number(params.get(name));
    return years.includes(value) ? value : fallback;
  };
  const known = new Set(core.scores.map((r) => r.iso3));
  const chosen = [...new Set((params.get("c") ?? "").split(","))].filter((c) => known.has(c));

  const set = (changes: Record<string, string | null>) =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        for (const [k, v] of Object.entries(changes)) v === null ? next.delete(k) : next.set(k, v);
        return next;
      },
      { replace: true },
    );

  return { params, set, weights, years, year, chosen };
}

export const nameOf = (core: Core, iso3: string) => core.manifest.countries?.[iso3] ?? iso3;

export type Label = "Current" | "Check due" | "Estimated";

const estimated = new WeakMap<Core, Set<string>>();
export function scoreLabel(core: Core, iso3: string, year: number): Label {
  if (!estimated.has(core)) {
    estimated.set(core, new Set(core.indicators.filter((r) => r.status !== "real").map((r) => r.iso3 + r.year)));
  }
  return estimated.get(core)!.has(iso3 + year) ? "Estimated" : "Current";
}

export const factLabel = (nextCheck: string): Label =>
  nextCheck < new Date().toISOString().slice(0, 10) ? "Check due" : "Current";

export const show = (value: number | null, digits = 1) =>
  value === null ? "Not available" : value.toFixed(digits);

export const SCORE_SOURCE = "World Bank and UNDP";
export const showDrafts = import.meta.env.MODE === "drafts";

/** Facts other than rates and history are checked again after a year. */
export const yearAfter = (day: string) => `${Number(day.slice(0, 4)) + 1}${day.slice(4)}`;
