// Find a place by the name people use, and say honestly which figures describe it.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { CareLevel } from "./Care";
import { Flag, Panel } from "./components";
import Icon, { type IconName } from "./Icon";
import { loadCare, loadClimate, loadCulture, loadFood, loadLife, loadPlaces, useLoaded, type Core, type Country, type Places } from "./lib/data";
import { airportsNear, everywhere, find, inside, mentions, people, placeAt, type Place, type PlaceKind } from "./lib/places";
import { MONTHS, isDesert, weatherInWords, weatherOf } from "./lib/climate";
import { nameOf } from "./lib/view";

const ICONS: Record<PlaceKind, IconName> = {
  country: "globe", island: "map-pin", region: "map", disputed: "map", city: "map-pin", town: "map-pin", area: "map-pin", airport: "plane",
};
const WORDS: Record<PlaceKind, string> = {
  country: "Country", island: "Island", region: "Region", disputed: "Region", city: "City", town: "Town", area: "Area", airport: "Airport",
};
const FIRST = 14;

/** The large list loads only when a reader asks for a place. */
export function useAllPlaces(core: Core, wanted: boolean) {
  const { data, error } = useLoaded(async () => (wanted ? loadPlaces() : null), wanted ? "places" : "none");
  const all = useMemo(() => (data ? everywhere(data, core.manifest.countries ?? {}) : []), [data, core]);
  return { data, all, error };
}

const stop = (text: string) => (text.endsWith(".") ? text : `${text}.`); // "Korea, Rep." has one already

/** "Ubud is a town in Bali, Indonesia." */
export function whatItIs(place: Place, country: string): string {
  if (place.kind === "disputed" || place.disputed) return `Our source lists ${place.name} under ${country.replace(/\.$/, "")}. Its status is disputed.`;
  const word = WORDS[place.kind].toLowerCase();
  const where = place.region && place.region !== place.name && place.region !== country ? `${place.region}, ${country}` : country;
  return stop(`${place.name} is ${/^[aio]/.test(word) ? "an" : "a"} ${word} in ${where}`);
}

export function PlaceSearch({ core, label, onPick }: { core: Core; label: string; onPick: (place: Place) => void }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [wanted, setWanted] = useState(false);
  const { data, all, error } = useAllPlaces(core, wanted);
  const typed = text.trim().length > 1;
  const found = open && typed ? find(all, text) : [];
  const say = !open || !typed ? "" : error || (wanted && data === null) ? "The list of places could not be loaded." : !data ? "Loading places…"
    : found.length ? `${found.length} found` : "Nothing found. We list countries, regions, larger towns and some famous small places. Try the island or region it is in.";
  return (
    <div className="place-search">
      <label className="field"><span>{label}</span>
        <input type="search" value={text} placeholder="For example Bali or Kyoto" autoComplete="off" onFocus={() => setWanted(true)}
          onChange={(e) => { setText(e.target.value); setOpen(true); setWanted(true); }} />
      </label>
      <p role="status" className="hint">{say}</p>
      {found.length > 0 && (
        <ul>
          {found.map((p) => (
            <li key={p.iso3 + p.id}>
              <button type="button" onClick={() => { onPick(p); setText(p.name); setOpen(false); }}>
                <Icon name={ICONS[p.kind]} size={18} />
                <span>{p.name}<small><Flag iso3={p.iso3} /> {p.kind === "country" ? "Country" : `${WORDS[p.kind]} · ${nameOf(core, p.iso3)}`}</small></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** On the map card: the score under it is not a score of the place someone typed. */
export function PlaceNote({ core, iso3, at }: { core: Core; iso3: string; at: string | null }) {
  const { all } = useAllPlaces(core, at !== null);
  const { search } = useLocation();
  const place = placeAt(all, iso3, at);
  const country = nameOf(core, iso3);
  if (!place || place.name === country) return null;
  return (
    <p className="place-note">
      {whatItIs(place, country)} <strong>The score is for the whole country.</strong>{" "}
      <Link to={{ pathname: "/travel", search }}>More about {place.name}</Link>
    </p>
  );
}

interface Line { text: string; from: string; url?: string }

/** Every line of ours that names the place. */
function useLines(iso3: string, country: Country | null | undefined): Line[] {
  const care = useLoaded(loadCare, "care").data?.countries[iso3];
  const culture = useLoaded(loadCulture, "culture").data?.countries[iso3];
  const life = useLoaded(loadLife, "life").data?.countries[iso3];
  const food = useLoaded(loadFood, "food").data?.countries[iso3];
  return [
    ...(care?.cautions ?? []).map((c) => ({ from: "Take care", text: c.text, url: c.source_url })),
    ...(culture?.tips ?? []).map((t) => ({ from: "Good to know", text: t.text, url: t.source_url })),
    ...(life ?? []).map((f) => ({ from: f.topic, text: f.text, url: f.source_url })),
    ...(food?.facts ?? []).map((f) => ({ from: f.topic === "Dishes" ? "Food" : f.topic, text: f.text, url: f.source_url })),
    ...(country?.places ?? []).filter((p) => p.status === "approved").map((p) => ({ from: "Landmark", text: `${p.name}: ${p.description}`, url: p.source_url })),
    ...(country?.fun_facts ?? []).filter((f) => f.status === "approved").map((f) => ({ from: "Fact", text: f.text, url: f.source_url })),
  ];
}

const RAIN = [["dry", "Drier"], ["mid", "Normal"], ["wet", "Wetter"]] as const;

/** Twelve months, estimated. A place as large as Java has no single weather, so it gets none. */
function PlaceWeather({ place, town }: { place: Place; town: boolean }) {
  const data = useLoaded(() => loadClimate(place.iso3), place.iso3).data;
  const here = weatherOf(data, place);
  if (!data || !here) return null;
  const [warm, rain] = here;
  const desert = isDesert(rain);
  return (
    <>
      <h3><Icon name="sun" size={18} /> Usual weather</h3>
      <p>{weatherInWords(here)}</p>
      <ol className="months">
        {MONTHS.map((month, m) => {
          const [mark, word] = desert ? ["mid", "Little rain"] : RAIN[Number(rain[m])];
          return <li key={month} className={mark}><b>{month}</b><span>{warm[m]}°C</span><small>{word}</small></li>;
        })}
      </ol>
      <p className="hint">Day and night together, so afternoons are warmer.{!desert && " “Wetter” and “drier” compare the months of this place with each other."}{place.kind === "island" ? " Estimated for the coast. Hills are cooler." : town ? " Estimated for its largest town. Hills and coasts can differ." : ""}</p>
      <p className="source">Source: <a href="https://power.larc.nasa.gov/">NASA POWER</a>, averages of {data.years.replace("-", "–")} · checked {data.checked} · <strong>Estimated</strong></p>
    </>
  );
}

/** The official advice for the country in full. A name can be spelled in many ways, so we never say that it does not count here. */
function Advice({ iso3, country, search }: { iso3: string; country: string; search: string }) {
  const { data, error } = useLoaded(loadCare, "care");
  const here = data?.countries[iso3];
  if (data === undefined && !error) return <p>Loading the travel advice…</p>;
  return (
    <>
      <h3>Travel advice for {country.replace(/\.$/, "")}</h3>
      {data === null ? <p>The warnings could not be loaded.</p> : <CareLevel iso3={iso3} />}
      {here && here.stay_out.length > 0 && <>
        <p>Check if one of these covers the place you want to go to. Names can be spelled in other ways.</p>
        <ul className="stay-out">{here.stay_out.map((s) => <li key={s.where}><b>{s.advice === "all" ? "Do not go:" : "Only go if you must:"}</b> {s.where}</li>)}</ul>
      </>}
      <p><a href={here?.advice_url ?? "https://www.gov.uk/foreign-travel-advice"}>Read the official travel advice</a>{here && <> or see <Link to={{ pathname: `/country/${iso3}`, search }}>all our warnings for the country</Link></>}.</p>
    </>
  );
}

export function PlaceCard({ core, data, all, place, written, set, focus }: {
  core: Core; data: Places; all: Place[]; place: Place; written: Country | null | undefined; focus: boolean; set: (changes: Record<string, string | null>) => void;
}) {
  const { search } = useLocation();
  const country = nameOf(core, place.iso3);
  const [every, setEvery] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  // The button that was pressed is gone, so a keyboard reader would start again at the top of the page.
  useEffect(() => { if (focus) card.current?.focus(); }, []);
  const near = airportsNear(data, place);
  const towns = inside(all, place);
  const around = place.region && place.region !== place.name ? place.region : null;
  const same = place.name === country;
  const names = same ? [] : [place.name, ...(place.kind === "airport" ? [] : place.other), ...(around ? [around] : [])];
  const lines = mentions(names, useLines(place.iso3, written), (l) => l.text);
  return (
    <div ref={card} tabIndex={-1} role="group" aria-label={place.name}>
    <Panel icon={ICONS[place.kind]} title={place.name} className="wide place-card">
      <p>{whatItIs(place, country)}{place.people ? ` It has ${people(place.people)}.` : ""}{place.kind !== "airport" && place.other.length > 0 && ` Also called or part of this search: ${place.other.join(", ")}.`}</p>
      {!same && <p className="notice"><strong>We have no separate score for {place.name}.</strong> Our scores, prices and tips are for all of {country.replace(/\.$/, "")}. Life in {place.name} can be very different. <Link to={{ pathname: `/country/${place.iso3}`, search }}>Open the country page</Link></p>}
      <Advice iso3={place.iso3} country={country} search={search} />
      {towns.length > 0 && <>
        <h3>Places in {place.name}</h3>
        <div className="chips">{(every ? towns : towns.slice(0, FIRST)).map((t) => <button key={t.id} type="button" onClick={() => set({ at: t.id })}>{t.name}</button>)}
          {!every && towns.length > FIRST && <button type="button" onClick={() => setEvery(true)}>Show all {towns.length}</button>}</div>
      </>}
      {place.kind !== "airport" && place.kind !== "country" && <PlaceWeather place={place} town={place.kind === "region" || towns.length > 0} />}
      {place.kind !== "airport" && <>
        <h3>Nearest airports</h3>
        {near.length ? (
          <ul className="near">{near.map((a) => (
            <li key={a.code}><Icon name="plane" size={18} /><span>{a.name} ({a.code})<small>{a.km < 10 ? "less than 10 km" : `about ${Math.round(a.km / 5) * 5} km`} away in a straight line</small></span>
              <button type="button" onClick={() => set({ to: a.code })} aria-label={`Measure to here: ${a.name}`}>Measure to here</button></li>
          ))}</ul>
        ) : <p>Our source lists no airport with scheduled flights within 200 km in {country.replace(/\.$/, "")}.</p>}
        {near.length > 0 && <p className="hint">Water or mountains can lie between, so the way by road or boat is longer.{place.own !== undefined && (place.kind === "region" || towns.length > 0) ? ` Measured from the largest town.` : ""}</p>}
      </>}
      {!same && <>
        <h3>Where our pages name {around ? `${place.name} or ${around}` : place.name}</h3>
        {lines.length ? <ul className="tips">{lines.map((l) => <li key={l.from + l.text}><b>{l.from}</b><p>{l.text}</p>{l.url && <a href={l.url} aria-label={`Source: ${l.from}, ${l.text}`}>Source</a>}</li>)}</ul>
          : <p>None of our tips name it. The advice and the warnings for the whole country still count here.</p>}
      </>}
      <p className="source">Places: <a href="https://www.geonames.org/">GeoNames</a> (CC BY 4.0, shortened) · checked {data.checked}</p>
    </Panel>
    </div>
  );
}
