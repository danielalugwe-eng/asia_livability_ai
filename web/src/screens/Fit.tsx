// Two ways to use the same limits: check the places someone has in mind, or let the page look for them.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { Flag, Panel } from "../components";
import Icon, { type IconName } from "../Icon";
import { loadCare, loadClimate, useLoaded, type Climate, type Core } from "../lib/data";
import { MONTHS, weatherInWords, weatherOf } from "../lib/climate";
import { isOld } from "../lib/care";
import { reader, type Read } from "../lib/pasted";
import { GAPS, HIGHS, KMS, LOWS, MOST, OLD, PRICES, SIZES, asText, cost, find, group, isDisputed, judge, limitsFrom, limitsInWords, pack, scope, unpack, verdict, type Limits, type Result, type Shelf, type State } from "../lib/fit";
import { people, plain, type Place } from "../lib/places";
import { nameOf, useChoices } from "../lib/view";
import { useAllPlaces } from "../PlaceSearch";
import { FindTabs } from "../Tabs";
import { Problem } from "../App";

const ICONS: Record<"stop" | "read" | State, IconName> = { stop: "triangle-alert", read: "triangle-alert", yes: "shield-check", close: "search", no: "x", unknown: "search" };
const MARKS: Record<State, [IconName, string]> = { yes: ["plus", "Fits"], close: ["search", "Close"], no: ["minus", "Does not fit"], unknown: ["search", "Not known"] };
const LABELS = { warm: "Temperature", airport: "Airport", price: "Prices" };

/** All the files the checks need. The weather of a country is a small file of its own. */
function useShelf(core: Core, wanted: string[]) {
  const { data: places, all, error } = useAllPlaces(core, true);
  const care = useLoaded(loadCare, "care");
  const key = [...new Set(wanted)].sort().join();
  const climate = useLoaded(async () => {
    const codes = key ? key.split(",") : [];
    const files = await Promise.all(codes.map((iso3) => loadClimate(iso3).catch(() => null)));
    return Object.fromEntries(codes.map((iso3, i) => [iso3, files[i]])) as Record<string, Climate | null>;
  }, key).data;
  const careReady = care.data !== undefined || !!care.error;
  const shelf = useMemo<Shelf | null>(() => (places && climate && careReady ? { core, places, climate, care: care.data ?? null } : null), [core, places, climate, careReady, care.data]);
  return { shelf, all, error: error ?? (places === null ? "The list of places could not be loaded." : undefined) };
}

function Choice({ label, value, options, none, text, onChange }: { label: string; value: number | null; options: number[]; none?: string; text: (n: number) => string; onChange: (value: string) => void }) {
  return (
    <label className="field"><span>{label}</span>
      <select value={value ?? "any"} onChange={(e) => onChange(e.target.value)}>
        {none && <option value="any">{none}</option>}
        {options.map((n) => <option key={n} value={n}>{text(n)}</option>)}
      </select>
    </label>
  );
}

function LimitsPanel({ limits, set, size }: { limits: Limits; set: (changes: Record<string, string | null>) => void; size?: number }) {
  const { low, high, from, to } = limits;
  return (
    <Panel icon="sliders-horizontal" title="My limits" className="limits">
      <div className="limit-fields">
        <Choice label="Never colder than" value={low} options={LOWS} none="No limit" text={(n) => `${n}°C`} onChange={(v) => set({ lo: v })} />
        <Choice label="Never warmer than" value={high} options={HIGHS} none="No limit" text={(n) => `${n}°C`} onChange={(v) => set({ hi: v })} />
        <Choice label="From month" value={from} options={MONTHS.map((_, i) => i)} text={(n) => MONTHS[n]} onChange={(v) => set({ m: `${Number(v) + 1}-${to + 1}` })} />
        <Choice label="To month" value={to} options={MONTHS.map((_, i) => i)} text={(n) => MONTHS[n]} onChange={(v) => set({ m: `${from + 1}-${Number(v) + 1}` })} />
        <Choice label="An airport within" value={limits.km} options={KMS} none="No limit" text={(n) => `${n} km`} onChange={(v) => set({ km: v })} />
        <Choice label="What costs $100 in the US costs at most" value={limits.price} options={PRICES} none="No limit" text={(n) => `$${n}`} onChange={(v) => set({ max: v === "any" ? null : v })} />
        {size !== undefined && <Choice label="Size of the place" value={size} options={SIZES} text={(n) => (n ? `${n.toLocaleString("en")}+ people` : "Any size")} onChange={(v) => set({ size: v })} />}
      </div>
      <p className="hint">Temperatures are averages of day and night, so 24°C can mean afternoons of 30°C.</p>
      {low !== null && high !== null && low > high && <p className="notice">The coldest limit is above the warmest one, so nothing can fit.</p>}
    </Panel>
  );
}

function Card({ core, shelf, result, near = [], children }: { core: Core; shelf: Shelf; result: Result; near?: Result[]; children?: ReactNode }) {
  const { search } = useLocation();
  const { place, parts, care } = result;
  const { mark, text } = verdict(result);
  const weather = weatherOf(shelf.climate[place.iso3], place);
  const about = new URLSearchParams(search);
  about.set("p", place.iso3);
  about.set("at", place.id);
  const country = nameOf(core, place.iso3);
  return (
    <article className={`panel fit ${mark}`}>
      <h3 tabIndex={-1}>{place.name}</h3>
      <p className="hint"><Flag iso3={place.iso3} /> {place.region && place.region !== place.name ? `${place.region}, ` : ""}{country}{place.people ? ` · ${people(place.people)}` : ""}</p>
      <p className="verdict"><Icon name={ICONS[mark]} size={18} /> {text}</p>
      {care ? care.lines.length > 0 && (
        <details open={mark === "stop"}><summary>Travel advice for {country.replace(/\.$/, "")}: {care.text}</summary>
          <ul className="stay-out">{care.lines.map((l) => <li key={l.where}><b>{l.advice === "all" ? "Do not go:" : "Only go if you must:"}</b> {l.where}</li>)}</ul>
          <p><a href={care.url}>Read the official travel advice</a></p></details>
      ) : <p>The travel advice did not load. <a href="https://www.gov.uk/foreign-travel-advice">Read the official page</a>.</p>}
      {care && care.lines.length > 0 && mark !== "stop" && <ul className="stay-out on-paper">{care.lines.map((l) => <li key={l.where}><b>{l.advice === "all" ? "Do not go:" : "Only go if you must:"}</b> {l.where}</li>)}</ul>}
      {isDisputed(place) && <p>The status of this place is disputed.</p>}
      {parts.length > 0 && <ul className="parts">{parts.map((p) => <li key={p.id} className={p.state}><Icon name={MARKS[p.state][0]} size={18} /><span><b>{LABELS[p.id]}: {MARKS[p.state][1].toLowerCase()}.</b> {p.text}</span></li>)}</ul>}
      {weather && <p className="hint">{weatherInWords(weather)}</p>}
      {scope(place) && <p className="hint">{scope(place)}</p>}
      {near.length > 0 && <p className="hint">Also fits, close by: {near.map((r) => r.place.name).join(", ")}</p>}
      <div className="actions">
        <Link className="button" to={{ pathname: "/travel", search: `?${about}` }} aria-label={`More about ${place.name}`}><Icon name="map-pin" /> More</Link>
        {children}
      </div>
    </article>
  );
}

function Take({ text }: { text: () => string }) {
  const [said, setSaid] = useState("");
  const copy = () => navigator.clipboard.writeText(text()).then(() => setSaid("Copied. You can paste it into a message or a note."), () => setSaid("This browser did not allow copying. Use Print instead."));
  return (
    <div className="actions take">
      <button type="button" onClick={copy}><Icon name="copy" /> Copy the result</button>
      <button type="button" onClick={() => print()}><Icon name="printer" /> Print</button>
      <p role="status" className="hint">{said || "The web address of this page keeps your list and limits, so you can also send the link."}</p>
    </div>
  );
}

/** What did not load, or is too old to trust. Silence would look like "nothing there". */
function Faults({ core, shelf }: { core: Core; shelf: Shelf }) {
  const lost = Object.keys(shelf.climate).filter((iso3) => !shelf.climate[iso3]).map((iso3) => nameOf(core, iso3));
  return (
    <>
      {lost.length > 0 && <p className="notice">The weather of {lost.join(", ")} did not load, so places there cannot be judged now. Load the page again to retry.</p>}
      {shelf.care && isOld(shelf.care.checked) && <p className="notice">{OLD}</p>}
    </>
  );
}

const Sources = ({ shelf }: { shelf: Shelf }) => (
  <p className="source">Sources: weather <a href="https://power.larc.nasa.gov/">NASA POWER</a>, 2001–2025, <strong>Estimated</strong> · airports <a href="https://ourairports.com/data/">OurAirports</a> · places <a href="https://www.geonames.org/">GeoNames</a> · prices World Bank · advice <a href="https://www.gov.uk/foreign-travel-advice">GOV.UK</a>{shelf.care && `, checked ${shelf.care.checked}`}</p>
);

const NOTHING = { found: [], asked: [], countries: [], cut: [] };

export function Check({ core }: { core: Core }) {
  const { params, set } = useChoices(core);
  const limits = limitsFrom(params);
  const [text, setText] = useState("");
  const [read, setRead] = useState<Read & { cut: string[] }>(NOTHING);
  const [said, setSaid] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const { data, all } = useAllPlaces(core, true);
  const names = useMemo(() => reader(all), [all]);
  const list = useMemo(() => unpack(all, params.get("l")), [all, params]);
  const { shelf, error } = useShelf(core, list.map((p) => p.iso3));
  const gone = all.length ? new Set((params.get("l") ?? "").split("|").filter(Boolean)).size - list.length : 0;
  const results = shelf ? list.map((p) => judge(shelf, p, limits)) : [];
  const keep = (next: Place[]) => set({ l: next.length ? pack(next) : null });
  const add = () => {
    const now = names.read(text);
    const fresh = now.found.filter(({ place }) => !list.includes(place));
    const room = MOST - list.length;
    setRead({ ...now, cut: fresh.slice(room).map((f) => f.typed) });
    setSaid(fresh.length ? `${Math.min(fresh.length, room)} added.` : now.found.length ? "These places are on the list already." : now.asked.length || now.countries.length ? "Nothing added yet. See below." : "Type at least one name.");
    if (fresh.length && room > 0) { keep([...list, ...fresh.slice(0, room).map((f) => f.place)]); setText(""); heading.current?.focus(); }
  };
  const pick = (typed: string, place: Place) => {
    if (!list.includes(place)) keep([...list, place].slice(0, MOST));
    setRead({ ...read, asked: read.asked.filter((a) => a.typed !== typed) });
    heading.current?.focus();
  };
  const where = (p: Place) => `${p.name}, ${p.region && p.region !== p.name ? `${p.region}, ` : ""}${nameOf(core, p.iso3)}`;
  const renamed = read.found.filter((f) => list.includes(f.place) && plain(f.typed.split(",")[0]) !== plain(f.place.name));
  return (
    <>
      <FindTabs />
      <h1>Check my list</h1>
      <p className="lead">Did a friend, a video or an AI chat give you names? Paste them. We check each one against your limits and show the figure behind every answer.</p>
      <Panel icon="list-checks" title="The places in your mind" className="paste">
        <label className="field"><span>Up to 10 cities, islands or regions, one on each line or with commas</span>
          <textarea rows={4} value={text} placeholder={"Da Lat, Vietnam\nChiang Mai\nBandung"} onChange={(e) => setText(e.target.value)} /></label>
        <div className="actions"><button type="button" className="main" disabled={!data} onClick={add}><Icon name="search" /> Check these places</button>
          {list.length > 0 && <button type="button" onClick={() => { keep([]); setRead(NOTHING); setSaid("The list is empty."); heading.current?.focus(); }}><Icon name="x" /> Empty the list</button>}</div>
        <p role="status" className="hint">{said}</p>
        {gone > 0 && <p className="notice">{gone} of the places in this link {gone === 1 ? "is" : "are"} not in our list any more.</p>}
        {renamed.length > 0 && <p>We read {renamed.map((f) => `“${f.typed}” as ${where(f.place)}`).join("; ")}.</p>}
        {read.asked.map((a) => (
          <div key={a.typed} className="ask">
            <p>We do not know “{a.typed}”. {a.ideas.length ? "Did you mean one of these?" : "Check the spelling, or type the island or region it is in. We cover 47 countries and territories in Asia."}</p>
            {a.ideas.length > 0 && <div className="chips">{a.ideas.map((p) => <button key={p.iso3 + p.id} type="button" disabled={list.length >= MOST} onClick={() => pick(a.typed, p)}>{where(p)}</button>)}</div>}
          </div>
        ))}
        {read.countries.length > 0 && <p>{read.countries.join(", ")}: {read.countries.length === 1 ? "this is a whole country" : "these are whole countries"}. Name a city or an island there.</p>}
        {read.cut.length > 0 && <p className="notice">Ten places at most. Left out: {read.cut.join(", ")}.</p>}
      </Panel>
      <LimitsPanel limits={limits} set={set} />
      {error ? <Problem message={error} /> : <>
        <h2 ref={heading} tabIndex={-1}><Icon name="map-pin" /> {list.length ? `${list.length} ${list.length === 1 ? "place" : "places"} checked` : "No places yet"}</h2>
        {list.length > 0 && <p className="source">My limits: {limitsInWords(limits)}</p>}
        {list.length > 0 && !shelf && <p>Loading the figures…</p>}
        {shelf && list.length > 0 && <Faults core={core} shelf={shelf} />}
        {shelf && <div className="cards">{results.map((r) => {
          const same = names.others(r.place).filter((p) => !list.includes(p)).slice(0, 4);
          return (
            <Card key={r.place.iso3 + r.place.id} core={core} shelf={shelf} result={r}>
              {same.map((p) => <button key={p.iso3 + p.id} type="button" onClick={() => { keep(list.map((q) => (q === r.place ? p : q))); heading.current?.focus(); }}>Use {where(p)} instead</button>)}
              <button type="button" aria-label={`Remove ${r.place.name}`} onClick={() => { keep(list.filter((p) => p !== r.place)); heading.current?.focus(); }}><Icon name="x" /> Remove</button>
            </Card>
          );
        })}</div>}
        {shelf && list.length > 0 && <><p className="notice">{GAPS}</p><Take text={() => asText(results, limits, shelf, location.href)} /><Sources shelf={shelf} /></>}
      </>}
    </>
  );
}

const SHOWN = 12, MORE = 24;
export function Places({ core }: { core: Core }) {
  const { params, set } = useChoices(core);
  const { search } = useLocation();
  const limits = limitsFrom(params);
  const size = SIZES.find((n) => String(n) === params.get("size")) ?? 100_000;
  const { shelf, all, error } = useShelf(core, Object.keys(core.manifest.countries ?? {}));
  const key = JSON.stringify([limits, size]);
  const { fits, left, unsized, more } = useMemo(() => (shelf ? { ...find(shelf, all, limits, size), more: cost(shelf, all, limits, size) } : { fits: [], left: 0, unsized: [], more: [] }), [shelf, all, key]);
  const groups = useMemo(() => group(fits), [fits]);
  const [most, setMost] = useState(SHOWN);
  const cards = useRef<HTMLDivElement>(null);
  useEffect(() => setMost(SHOWN), [key]);
  // The button moves down or goes away, so the keyboard continues at the first new place.
  useEffect(() => { if (most > SHOWN) cards.current?.querySelectorAll("h3")[most - MORE]?.focus(); }, [most]);
  const shown = groups.slice(0, most);
  const list = unpack(all, params.get("l"));
  const check = new URLSearchParams(search);
  const toggle = (place: Place) => { const next = list.includes(place) ? list.filter((p) => p !== place) : [...list, place]; set({ l: next.length ? pack(next) : null }); };
  return (
    <>
      <FindTabs />
      <h1>Cities that fit</h1>
      <p className="lead">Set your limits. We go through every city, town and island on the site and show the ones that stay inside them.</p>
      <LimitsPanel limits={limits} set={set} size={size} />
      {error ? <Problem message={error} /> : !shelf ? <p>Loading the weather of 47 countries…</p> : <>
        <h2><Icon name="map-pin" /> <span role="status">{fits.length} {fits.length === 1 ? "place fits" : "places fit"}{groups.length < fits.length && `, in ${groups.length} areas`}</span></h2>
        <p className="source">My limits: {limitsInWords(limits)}{size > 0 && `, ${size.toLocaleString("en")} people or more`}</p>
        {more.length > 0 && <p className="hint">{more.map((m) => `Without the ${{ warm: "temperature", airport: "airport", price: "price" }[m.id]} limit: ${m.count.toLocaleString("en")} places`).join(" · ")}</p>}
        {left > 0 && <p className="hint">{left} more would fit, but we leave {left === 1 ? "it" : "them"} out: the official travel advice warns about the place, its region or the whole country, or its status is disputed.</p>}
        {fits.length === 0 && <p>Nothing fits. Widen one limit, or choose smaller places.</p>}
        {list.length > 0 && <p><Link className="button" to={{ pathname: "/find/check", search: `?${check}` }}><Icon name="list-checks" /> My list ({list.length})</Link></p>}
        <Faults core={core} shelf={shelf} />
        <div ref={cards} className="cards">{shown.map(([head, ...near]) => {
          const on = list.includes(head.place);
          return <Card key={head.place.iso3 + head.place.id} core={core} shelf={shelf} result={head} near={near}>
            <button type="button" aria-pressed={on} disabled={!on && list.length >= MOST} aria-label={`${on ? "On my list" : "Add to my list"}: ${head.place.name}`} onClick={() => toggle(head.place)}><Icon name={on ? "x" : "plus"} /> {on ? "On my list" : "Add to my list"}</button>
          </Card>;
        })}</div>
        {groups.length > shown.length && <p><button type="button" onClick={() => setMost(most + MORE)}>Show more ({groups.length - shown.length} areas left)</button></p>}
        {unsized.length > 0 && (
          <details><summary>{unsized.length} more {unsized.length === 1 ? "place is" : "places are"} inside your limits, but we do not know how many people live there</summary>
            <p>Many are islands and small towns that travellers know. Choose the ones you want to see in Check my list.</p>
            <div className="chips">{unsized.map(({ place }) => { const on = list.includes(place); return <button key={place.iso3 + place.id} type="button" aria-pressed={on} disabled={!on && list.length >= MOST} onClick={() => toggle(place)}>{place.name}, {nameOf(core, place.iso3)}</button>; })}</div>
          </details>
        )}
        <p className="notice">{GAPS}</p>
        {groups.length > 0 && <Take text={() => asText(shown.map(([head]) => head), limits, shelf, location.href)} />}
        <Sources shelf={shelf} />
      </>}
    </>
  );
}
