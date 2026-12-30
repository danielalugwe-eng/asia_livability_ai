import type { Care } from "./data";

type StayOut = Care["countries"][string]["stay_out"];
const isWhole = (where: string) => /^The (whole|rest of the) country/.test(where);

/** The official advice in a few words. "The rest of the country" together with the other places is the whole country. */
export function adviceLevel(stayOut: StayOut) {
  const whole = stayOut.find((s) => isWhole(s.where));
  const never = stayOut.some((s) => s.advice === "all");
  if (!stayOut.length) return { mark: "none", text: "no warning against going" };
  if (!whole) return { mark: "some", text: never ? "do not go to some parts" : "go to some parts only if you must" };
  if (whole.advice === "all") return { mark: "whole", text: "do not go" };
  return { mark: "whole", text: never ? "go only if you must, and not at all to some parts" : "go only if you must" };
}

/** Safety changes fast, so the page says when the last check is more than 30 days old. */
export const isOld = (checked: string, now = new Date()) => now.getTime() - Date.parse(checked) > 31 * 86_400_000;
