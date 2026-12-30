// The usual weather of a place in words, from the monthly means in climate/<country>.json.
import type { Climate } from "./data";
import type { Place } from "./places";

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export type Weather = Climate["places"][string];

export const weatherOf = (data: Climate | null | undefined, place: Place): Weather | undefined => data?.places[`${place.lat},${place.lon}`];

/** "Nov to Mar" and "Jun": months in a row, also over the new year. */
export function monthsOf(rain: string, mark: string): string {
  const on = [...rain].map((r) => r === mark);
  if (on.every(Boolean) || !on.some(Boolean)) return "";
  const runs: string[] = [];
  for (let m = 0; m < 12; m++) {
    if (!on[m] || on[(m + 11) % 12]) continue;
    let end = m;
    while (on[(end + 1) % 12]) end = (end + 1) % 12;
    runs.push(end === m ? MONTHS[m] : `${MONTHS[m]} to ${MONTHS[end]}`);
  }
  return runs.join(", ");
}

/** Too little rain to say that one month is wetter than another. */
export const isDesert = (rain: string) => /^0+$/.test(rain);

export function weatherInWords([warm, rain]: Weather): string {
  const [high, low] = [Math.max(...warm), Math.min(...warm)];
  const heat = high - low <= 3 ? `About ${low === high ? low : `${low} to ${high}`}°C all year.` : `Warmest in ${MONTHS[warm.indexOf(high)]}, about ${high}°C. Coldest in ${MONTHS[warm.indexOf(low)]}, about ${low}°C.`;
  if (isDesert(rain)) return `${heat} Very little rain in a year, but sudden heavy rain can bring floods.`;
  const [wet, dry] = [monthsOf(rain, "2"), monthsOf(rain, "0")];
  return `${heat} ${wet ? `Wetter months: ${wet}.` : dry ? `Drier months: ${dry}.` : "Rain is spread over the year."}`;
}
