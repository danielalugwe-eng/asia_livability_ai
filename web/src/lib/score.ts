// The TypeScript copy of src/livability/scoring.py and the rank rule in build.py.
export const PILLARS = ["health", "economy", "education", "environment", "safety_infra"] as const;
export type Pillar = (typeof PILLARS)[number];
export type Pillars = Record<Pillar, number | null>;
export type Weights = Record<Pillar, number>;

export const PILLAR_LABELS: Record<Pillar, string> = {
  health: "Health",
  economy: "Economy",
  education: "Education",
  environment: "Environment",
  safety_infra: "Safety and infrastructure",
};

export const DEFAULT_WEIGHTS: Weights = {
  health: 0.3, economy: 0.25, education: 0.15, environment: 0.2, safety_infra: 0.1,
};

export function overallScore(pillars: Pillars, weights: Weights, minimum = 4): number | null {
  if (Object.values(weights).some((w) => w < 0)) throw new Error("Weights cannot be negative");
  let total = 0;
  let sum = 0;
  let ready = 0;
  for (const name of PILLARS) {
    const value = pillars[name];
    if (value === null) continue;
    ready += 1;
    total += weights[name];
    sum += value * weights[name];
  }
  return ready < minimum || total <= 0 ? null : sum / total;
}

export function rankRows<T extends { iso3: string; pillars: Pillars }>(rows: T[], weights: Weights) {
  const scored = rows.map((row) => ({ ...row, overall: overallScore(row.pillars, weights) }));
  scored.sort((a, b) => (b.overall ?? -1) - (a.overall ?? -1) || a.iso3.localeCompare(b.iso3));
  return scored.map((row) => ({
    ...row,
    rank: row.overall === null ? null : 1 + scored.filter((o) => (o.overall ?? -1) > row.overall!).length,
  }));
}
