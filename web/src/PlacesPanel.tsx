// Find a place in a country, and measure how far two airports are.
import { useEffect, useId, useMemo, useState } from "react";
import { Panel } from "./components";
import CountryMap from "./CountryMap";
import Icon from "./Icon";
import type { Core, Places } from "./lib/data";
import { flyingTime, hours, kilometres, LONGEST } from "./lib/distance";
import { meant, offer, people, placesOf, search, stops, type Place, type Stop } from "./lib/places";
import { factLabel, nameOf, yearAfter } from "./lib/view";

const FIRST = 12;
const KINDS = [["", "All"], ["city", "Cities"], ["airport", "Airports"]] as const;
const count = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;
type Set = (changes: Record<string, string | null>) => void;

function Origin({ checked }: { checked: string }) {
  return <p className="source">Source: <a href="https://www.geonames.org/">GeoNames</a> (CC BY 4.0, shortened) and <a href="https://ourairports.com/data/">OurAirports</a> (public domain) · checked {checked} · <strong>{factLabel(yearAfter(checked))}</strong></p>;
}

export function Finder({ core, data, iso3, set }: { core: Core; data: Places; iso3: string; set: Set }) {
  const [text, setText] = useState("");
  const [kind, setKind] = useState("");
  const [all, setAll] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const spots = useMemo(() => placesOf(data, iso3), [data, iso3]);
  const found = search(spots, text).filter((s) => !kind || s.kind === kind);
  const shown = all ? found : found.slice(0, FIRST);
  const chosen = spots.find((s) => s.id === picked);
  const name = nameOf(core, iso3);
  const airports = spots.filter((s) => s.kind === "airport").length;
  return (
    <Panel icon="map-pin" title={`Cities and airports in ${name}`} className="wide">
      <p className="hint">{count(spots.length - airports, "city or large town", "cities and large towns")}, {count(airports, "airport", "airports")} with scheduled flights. Small towns are not in this list.{airports === 0 && " The source lists no airport with scheduled flights here."}</p>
      <div className="finder">
        <div className="finder-list">
          <label className="field"><span>Search a city, an airport or its code</span><input type="search" value={text} onChange={(e) => { setText(e.target.value); setAll(false); }} /></label>
          <div className="chips" role="group" aria-label="What to list">
            {KINDS.map(([k, title]) => <button key={title} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setAll(false); }}>{title}</button>)}
          </div>
          <p role="status" className="hint">{found.length ? `${found.length} found` : "Nothing found in this list of larger towns. Try the search at the top of the page."}</p>
          <div className="spots" tabIndex={0} role="region" aria-label="Places found"><ul>
            {shown.map((s) => (
              <li key={s.id}>
                <button type="button" aria-pressed={s.id === picked} onClick={() => setPicked(s.id === picked ? null : s.id)}>
                  <Icon name={s.kind === "airport" ? "plane" : "map-pin"} size={18} />
                  <span>{s.name}<small>{s.kind === "airport" ? `${s.id}${s.town && ` · ${s.town}`}` : people(s.people)}</small></span>
                </button>
              </li>
            ))}
          </ul></div>
          {found.length > shown.length && <button type="button" onClick={() => setAll(true)}>Show all {found.length}</button>}
        </div>
        <div>
          <CountryMap iso3={iso3} name={name} spots={spots} picked={picked} onPick={setPicked} />
          <ul className="legend" aria-label="Signs on the map"><li><span className="dot" />City, larger for more people</li><li><span className="diamond" />Airport</li></ul>
          {chosen && (
            <div className="actions chosen-spot">
              <p><strong>{chosen.name}</strong> {chosen.kind === "airport" ? `(${chosen.id})` : people(chosen.people)}</p>
              {chosen.kind === "airport" && <>
                <button type="button" onClick={() => set({ from: chosen.id })}>Measure from here</button>
                <button type="button" onClick={() => set({ to: chosen.id })}>Measure to here</button>
              </>}
            </div>
          )}
        </div>
      </div>
      <Origin checked={data.checked} />
      <p className="source">Borders are for illustration and imply no position on disputed areas. City populations come from many sources and years.</p>
    </Panel>
  );
}

function AirportBox({ label, all, named, data, code, onChange }: { label: string; all: Stop[]; named: Place[]; data: Places; code: string | null; onChange: (code: string | null) => void }) {
  const stop = all.find((s) => s.code === code);
  const id = useId();
  const [text, setText] = useState(stop?.text ?? "");
  const lost = text.trim() !== "" && !meant(all, text);
  useEffect(() => { if (stop) setText(stop.text); }, [stop]); // chosen on the map
  // "Dubai" starts with DUB, the code of Dublin. So a code counts only once the reader has finished.
  const finish = () => { const found = meant(all, text); if (found) { setText(found.text); onChange(found.code); } };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-describedby={`${id}hint`} type="text" list={`${id}list`} value={text} placeholder="Type a town or a code" autoComplete="off"
        onChange={(e) => { setText(e.target.value); onChange(/\([A-Z0-9]{3}\)$/.test(e.target.value) ? meant(all, e.target.value)?.code ?? null : null); }}
        onKeyDown={(e) => { if (e.key === "Enter") finish(); }} onBlur={finish} />
      <datalist id={`${id}list`}>{offer(all, text, 40, named, data).map((s) => <option key={s.text} value={s.text} />)}</datalist>
      <small id={`${id}hint`}>{lost && "Choose an airport from the list, or type its code."}</small>
    </div>
  );
}

export function Distance({ core, data, named, from, to, set }: { core: Core; data: Places; named: Place[]; from: string | null; to: string | null; set: Set }) {
  const all = useMemo(() => stops(data, (iso3) => nameOf(core, iso3)), [core, data]);
  const [a, b] = [from, to].map((code) => all.find((s) => s.code === code));
  const km = a && b && a !== b ? kilometres(a.at, b.at) : null;
  const time = km === null ? null : flyingTime(km);
  return (
    <Panel icon="plane" title="How far is it?" className="wide">
      <p className="hint">Choose your home airport and one in Asia. Large airports all over the world are in the list.</p>
      <div className="choose">
        <AirportBox label="From" all={all} named={named} data={data} code={from} onChange={(code) => set({ from: code })} />
        <AirportBox label="To" all={all} named={named} data={data} code={to} onChange={(code) => set({ to: code })} />
      </div>
      <div role="status">
        {km === null ? <p className="hint">{a && a === b ? "Choose two different airports." : "Choose two airports to see the distance."}</p> : (
          <>
            <p className="far"><b>{Math.round(km).toLocaleString("en")} km</b> in a straight line</p>
            <p>{time ? <>Estimated flying time without a stop: <b>{hours(time[0])} to {hours(time[1])} hours</b></> : km > LONGEST ? "Too far for an airliner to fly without a stop." : "Too close to estimate a flying time."}</p>
            <p className="notice"><strong>This does not mean a direct flight exists.</strong> Check the airport or an airline. Real flights can take longer, for example around closed airspace.</p>
          </>
        )}
      </div>
      <Origin checked={data.checked} />
    </Panel>
  );
}
