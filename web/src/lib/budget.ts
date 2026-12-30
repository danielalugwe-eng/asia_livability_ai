// A reader's own monthly costs. Everything stays in the page.
import { parseAmount } from "./money";

export const ITEMS = [
  ["rent", "Rent"], ["power", "Electricity, water, internet"], ["food", "Food"], ["transport", "Transport"],
  ["school", "School"], ["insurance", "Health insurance"], ["permits", "Permits and taxes"], ["other", "Other"],
] as const;

/** An empty line costs nothing. A line that is not a number is named, and never counted as zero in silence. */
export function total(typed: Record<string, string>, code = ""): { sum: number; wrong: string[] } {
  let sum = 0;
  const wrong: string[] = [];
  for (const [id] of ITEMS) {
    const text = (typed[id] ?? "").trim();
    if (!text) continue;
    const value = parseAmount(text, code);
    if (value === null) wrong.push(id);
    else sum += value;
  }
  return { sum, wrong };
}
