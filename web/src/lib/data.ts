// Loads the JSON files and rejects any that do not match the shapes in schemas/.
import { useEffect, useState } from "react";
import { z } from "zod";

z.config({ jitless: true }); // the content policy allows no code made at run time

const day = z.iso.date();
const url = z.string().regex(/^https?:\/\//);
const score = z.number().min(0).max(100).nullable();
const status = z.enum(["approved", "draft"]);

const manifest = z.strictObject({
  build_date: day,
  latest_year: z.int(),
  goalpost_version: z.string(),
  sample: z.boolean(),
  sources: z.array(z.strictObject({ name: z.string(), url, licence: z.string() })),
  countries: z.record(z.string(), z.string()).optional(),
  forecast_test: z
    .strictObject({
      method: z.string(),
      range_coverage: z.number().nullable(),
      average_error: z.record(z.string(), z.number()),
      tested_from: z.int().optional(),
    })
    .optional(),
});
const scores = z.array(
  z.strictObject({
    iso3: z.string().length(3),
    year: z.int(),
    pillars: z.strictObject({
      health: score, economy: score, education: score, environment: score, safety_infra: score,
    }),
    overall: score,
    rank: z.int().nullable(),
  }),
);
const indicators = z.array(
  z.strictObject({
    iso3: z.string(),
    year: z.int(),
    indicator: z.string(),
    value: z.number().nullable(),
    unit: z.string(),
    status: z.enum(["real", "interpolated", "carried"]),
    source: z.string(),
  }),
);
const forecasts = z.array(
  z.strictObject({
    iso3: z.string(),
    year: z.int(),
    middle: score,
    low: score,
    high: score,
    method: z.enum(["no_change", "damped_trend", "ridge"]),
    past_error: z.number().nullable(),
  }),
);
const jump = { iso3: z.string(), indicator: z.string(), year: z.int() };
const quality = z.strictObject({
  omitted: z.array(z.strictObject({ iso3: z.string(), indicator: z.string(), name: z.string(), last_year: z.int() })),
  rejected: z.array(z.strictObject({ ...jump, value: z.number() })),
  jumps: z.array(z.strictObject({ ...jump, name: z.string(), before: z.number(), after: z.number() })),
});
const figure = z.strictObject({ value: z.number(), year: z.int() }).nullable();
const money = z.strictObject({
  checked: day,
  rates_date: day,
  popular: z.array(z.strictObject({ code: z.string(), name: z.string(), rate: z.number().positive() })),
  countries: z.array(z.strictObject({
    iso3: z.string(), code: z.string(), currency: z.string(), also: z.array(z.string()), note: z.string().nullable(),
    rate: z.number().positive().nullable(), prices: figure, inflation: figure, food: figure,
  })),
});
const spot = [z.number().min(-90).max(90), z.number().min(-180).max(180)] as const;
const airport = [z.string().length(3), z.string(), z.string(), ...spot] as const;
const inRegion = z.int().min(0).nullable(); // the place of the region in the areas of the same country
const places = z.strictObject({
  checked: day,
  cities: z.record(z.string(), z.array(z.tuple([z.string(), ...spot, z.int().min(0), inRegion]))),
  areas: z.record(z.string(), z.array(z.tuple([z.string(), z.enum(["region", "disputed", "island", "city", "town", "area"]), ...spot, inRegion, z.array(z.string())]))),
  airports: z.record(z.string(), z.array(z.tuple([...airport]))),
  elsewhere: z.array(z.tuple([...airport, z.string().length(2)])),
});
const culture = z.strictObject({
  checked: day,
  countries: z.record(z.string().length(3), z.strictObject({
    advice_url: url,
    tips: z.array(z.strictObject({
      topic: z.enum(["Tipping", "Eating", "Greetings", "Talking", "In public", "Homes", "Gifts", "Clothes", "Religion", "Photos", "Money", "Law"]),
      text: z.string(), source_url: url,
    })),
  })),
});
const care = z.strictObject({
  checked: day,
  countries: z.record(z.string().length(3), z.strictObject({
    advice_url: url,
    stay_out: z.array(z.strictObject({ advice: z.enum(["all", "essential"]), where: z.string() })),
    cautions: z.array(z.strictObject({
      topic: z.enum(["Official advice", "Belongings", "Personal safety", "Payments", "Documents", "Job offers", "Local law", "Taxis", "Transport", "Airport", "Drinks", "Protests", "Conflict", "Landmines", "Outdoors", "Photos", "Places", "Closed areas", "Roads", "Nature", "Health"]),
      text: z.string(), source_url: url,
    })),
  })),
});
const life = z.strictObject({
  checked: day,
  countries: z.record(z.string().length(3), z.array(z.strictObject({
    topic: z.enum(["Fitness", "Remote workers", "Community", "Daily life", "Known for"]), text: z.string(), source_url: url,
  }))),
});
const food = z.strictObject({
  checked: day,
  countries: z.record(z.string().length(3), z.strictObject({
    photo: z.strictObject({ dish: z.string(), author: z.string(), licence: z.string(), source_url: url }).nullable(),
    facts: z.array(z.strictObject({
      topic: z.enum(["Dishes", "Eating out", "Diet", "Local habit", "Water", "Stomach", "Allergy", "Medicines", "Emergency"]), text: z.string(), source_url: url,
    })),
  })),
});
/** One file for each country. The key of a place is "lat,lon", as in places.json. */
export const climate = z.strictObject({
  checked: day,
  years: z.string(),
  places: z.record(z.string(), z.tuple([z.array(z.int().min(-60).max(60)).length(12), z.string().regex(/^[012]{12}$/)])),
});
const changes = z.array(
  z.strictObject({
    date: day, iso3: z.string(), section: z.string(), before: z.unknown(), after: z.unknown(),
    reason: z.string(), source_url: url,
  }),
);
const fact = z.strictObject({
  value: z.union([z.string(), z.number(), z.array(z.string()), z.null()]),
  status,
  source_url: url.nullable(),
  checked: day,
  next_check: day,
});
const item = z.strictObject({ text: z.string(), source_url: url, checked: day, status });
const country = z.strictObject({
  iso3: z.string(),
  name: z.string(),
  analysis_date: day,
  facts: z.partialRecord(
    z.enum(["capital", "population", "area_km2", "languages", "currency", "exchange_rate", "price_level", "hdi"]),
    fact,
  ),
  history: z.strictObject({ text: z.string(), status, sources: z.array(url), checked: day, next_check: day }),
  analysis: z.strictObject({
    summary: z.string(), strengths: z.array(z.string()), weaknesses: z.array(z.string()),
    what_changed: z.array(z.string()), uncertain: z.array(z.string()), status, sources: z.array(url),
  }),
  fun_facts: z.array(item),
  places: z.array(
    z.strictObject({
      name: z.string(), description: z.string(), source_url: url, checked: day, status,
      fee: z.string().nullable(), season: z.string().nullable(),
      photo: z.strictObject({ file: z.string(), author: z.string(), licence: z.string(), source_url: url }).nullable(),
    }),
  ),
});

export const FILES = {
  manifest: ["manifest.json", manifest],
  scores: ["scores/scores.json", scores],
  indicators: ["scores/indicators.json", indicators],
  forecasts: ["forecasts/forecasts.json", forecasts],
  quality: ["quality.json", quality],
  money: ["money.json", money],
  places: ["places.json", places],
  culture: ["culture.json", culture],
  care: ["care.json", care],
  life: ["life.json", life],
  food: ["food.json", food],
} as const;

export type Manifest = z.infer<typeof manifest>;
export type ScoreRow = z.infer<typeof scores>[number];
export type IndicatorRow = z.infer<typeof indicators>[number];
export type ForecastRow = z.infer<typeof forecasts>[number];
export type Money = z.infer<typeof money>;
export type Places = z.infer<typeof places>;
export type Culture = z.infer<typeof culture>;
export type Care = z.infer<typeof care>;
export type Life = z.infer<typeof life>;
export type Food = z.infer<typeof food>;
export type Climate = z.infer<typeof climate>;
export type Quality = z.infer<typeof quality>;
export type Country = z.infer<typeof country>;
export type Change = z.infer<typeof changes>[number];

export interface Core {
  manifest: Manifest;
  scores: ScoreRow[];
  indicators: IndicatorRow[];
  forecasts: ForecastRow[];
  quality: Quality;
  /** Null when the file is missing or broken. The scores do not need it. */
  money: Money | null;
}

const cache = new Map<string, Promise<unknown>>();

/** Returns null for a file that does not exist, and throws for one that is invalid. */
function load<T>(path: string, schema: z.ZodType<T>): Promise<T | null> {
  if (!cache.has(path)) {
    cache.set(
      path,
      fetch(`./data/${path}`).then(async (response) => {
        // A dev server answers a missing file with the HTML page, not a 404.
        if (response.status === 404 || response.headers.get("content-type")?.includes("text/html")) return null;
        if (!response.ok) throw new Error(`${path}: the server answered ${response.status}`);
        const parsed = schema.safeParse(await response.json().catch(() => undefined));
        if (!parsed.success) throw new Error(`${path} is not a valid data file`);
        return parsed.data;
      }),
    );
  }
  return cache.get(path) as Promise<T | null>;
}

async function required<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const data = await load(path, schema);
  if (data === null) throw new Error(`${path} is missing`);
  return data;
}

export const loadCore = async (): Promise<Core> => {
  const [m, s, i, f, q, money] = await Promise.all([
    required(FILES.manifest[0], FILES.manifest[1]),
    required(FILES.scores[0], FILES.scores[1]),
    required(FILES.indicators[0], FILES.indicators[1]),
    required(FILES.forecasts[0], FILES.forecasts[1]),
    required(FILES.quality[0], FILES.quality[1]),
    load(FILES.money[0], FILES.money[1]).catch(() => null),
  ]);
  return { manifest: m, scores: s, indicators: i, forecasts: f, quality: q, money };
};
export const loadCountry = (iso3: string) => load(`countries/${iso3}.json`, country);
/** Large, so only the screen that needs it loads it. */
export const loadPlaces = () => load(FILES.places[0], FILES.places[1]);
/** Only the screens that show the tips load them. */
export const loadCulture = () => load(FILES.culture[0], FILES.culture[1]);
export const loadCare = () => load(FILES.care[0], FILES.care[1]);
export const loadLife = () => load(FILES.life[0], FILES.life[1]);
export const loadFood = () => load(FILES.food[0], FILES.food[1]);
export const loadClimate = (iso3: string) => load(`climate/${iso3}.json`, climate);
export const loadChanges = () => load("changes.json", changes);

export function useLoaded<T>(get: () => Promise<T>, key: string) {
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key });
  useEffect(() => {
    let live = true;
    get().then(
      (data) => live && setState({ key, data }),
      (error: Error) => live && setState({ key, error: error.message }),
    );
    return () => {
      live = false;
    };
  }, [key]);
  return state.key === key ? state : { key };
}
