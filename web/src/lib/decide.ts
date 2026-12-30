// The questions people ask before a move, from our research on moving to Bali. They are the same for every country.
export type Who = "alone" | "family" | "retired";
export const FOR_WHOM: [Who, string][] = [["alone", "Alone or as a couple"], ["family", "With children"], ["retired", "Retired"]];

export interface Question { id: string; ask: string; why: string; link?: "entry" | "health" | "safety"; only?: Who }

const ALL: Question[] = [
  { id: "stay", ask: "Which permit lets me stay as long as I want?", why: "A visit and a move need different papers.", link: "entry" },
  { id: "work", ask: "May I work there, also online for a company abroad?", why: "Working without the right permit can end in a fine or removal.", only: "alone" },
  { id: "work-family", ask: "May both adults work, and may the children stay?", why: "Ask for each person. One permit does not always cover the others.", only: "family" },
  { id: "pension", ask: "Will my pension be paid there, and does it count as income for the permit?", why: "Ask your pension office before you leave.", only: "retired" },
  { id: "month", ask: "What does one month cost in the exact city?", why: "National averages hide this. Collect three real prices for a home." },
  { id: "rent", ask: "How many months of rent must I pay ahead?", why: "Ask what happens to the money if you leave early." },
  { id: "school", ask: "Which school has a place, in which language, and what does it cost in total?", why: "Ask about extra fees, and visit before you pay.", only: "family" },
  { id: "hospital", ask: "Where is the nearest good hospital, and who pays?", why: "Ask if you must pay before you are treated.", link: "health" },
  { id: "insurance", ask: "Does my insurance cover my age, my illnesses, a motorbike and a flight home for treatment?", why: "Get the answer in writing." },
  { id: "care", ask: "Who helps me every day if I become ill?", why: "Think about language, home help and the way to family.", only: "retired" },
  { id: "tax", ask: "After how many days must I pay tax there, and do I still pay at home?", why: "Ask the tax offices of both countries." },
  { id: "roads", ask: "How will I get around, and is my driving licence valid?", why: "An accident without a valid licence can leave you without insurance.", link: "safety" },
  { id: "nature", ask: "Can a flood, storm, earthquake or bad air reach my home?", why: "Ask neighbours, and visit in the worst season.", link: "safety" },
  { id: "online", ask: "How fast is the internet in the home, and how often does the power go off?", why: "Test it there before you sign." },
  { id: "people", ask: "Where will I meet people?", why: "Join one sports, language or hobby group in the first week." },
  { id: "back", ask: "Can I pay for the way back?", why: "Keep money for a flight and three months at home." },
];

export const questions = (who: Who) => ALL.filter((q) => !q.only || q.only === who);

/** Guides of the UK government that exist, each one opened on 30 December 2026. */
export const LIVING: Record<string, string> = Object.fromEntries([
  ...Object.entries({ BGD: "bangladesh", BHR: "bahrain", CHN: "china", GEO: "georgia", IDN: "indonesia", IND: "india", JPN: "japan", KHM: "cambodia", KOR: "south-korea", KWT: "kuwait", LKA: "sri-lanka", MYS: "malaysia", PAK: "pakistan", QAT: "qatar", SAU: "saudi-arabia", SGP: "singapore", THA: "thailand", TUR: "turkey", VNM: "vietnam", ARE: "the-united-arab-emirates", PHL: "the-philippines" })
    .map(([iso3, end]) => [iso3, `living-in-${end}`]),
]);
