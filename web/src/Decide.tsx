// Questions to answer before a move. The page asks them; only the official pages can answer.
import { useState } from "react";
import { Link } from "react-router";
import { Panel } from "./components";
import Icon from "./Icon";
import { loadCare, useLoaded } from "./lib/data";
import { FOR_WHOM, LIVING, questions, type Who } from "./lib/decide";

const KEY = (iso3: string) => `decide-${iso3}`;
/** The ticks stay on this device. A private window may refuse to keep them. */
function remembered(iso3: string): string[] {
  try { return JSON.parse(localStorage.getItem(KEY(iso3)) ?? "[]") as string[]; } catch { return []; }
}

export function DecidePanel({ iso3, name, places }: { iso3: string; name: string; places: { pathname: string; search: string } }) {
  const advice = useLoaded(loadCare, "care").data?.countries[iso3]?.advice_url;
  const [who, setWho] = useState<Who>("alone");
  const [done, setDone] = useState(() => remembered(iso3));
  const list = questions(who);
  const tick = (id: string) => {
    const next = done.includes(id) ? done.filter((d) => d !== id) : [...done, id];
    setDone(next);
    try { localStorage.setItem(KEY(iso3), JSON.stringify(next)); } catch { /* not kept, which is fine */ }
  };
  const link = { entry: ["Entry rules", "/entry-requirements"], health: ["Health advice", "/health"], safety: ["Safety advice", "/safety-and-security"] } as const;
  return (
    <Panel icon="list-checks" title="Before you decide" className="wide">
      <p>Our score cannot answer these questions, and we do not tell anyone that they qualify for a permit. Tick what you have found out.</p>
      <div className="chips" role="group" aria-label="Who is moving?">
        {FOR_WHOM.map(([id, text]) => <button key={id} type="button" aria-pressed={who === id} onClick={() => setWho(id)}>{text}</button>)}
      </div>
      <p role="status" className="hint">{list.filter((q) => done.includes(q.id)).length} of {list.length} answered</p>
      <ul className="decide">
        {list.map((q) => (
          <li key={q.id}>
            <label><input type="checkbox" checked={done.includes(q.id)} onChange={() => tick(q.id)} /><span><b>{q.ask}</b> {q.why}</span></label>
            {q.link && advice && <a href={advice + link[q.link][1]} aria-label={`${link[q.link][0]} for ${name}: ${q.ask}`}>{link[q.link][0]}</a>}
          </li>
        ))}
      </ul>
      <p className="actions">
        <Link className="button" to={places}><Icon name="map-pin" /> Look at one city or island</Link>
      </p>
      <p className="source">
        {LIVING[iso3] ? <>For British people, the UK government also has a guide to <a href={`https://www.gov.uk/guidance/${LIVING[iso3]}`}>living in {name}</a>. </> : null}
        The links are UK government pages, because they exist for all 47 places. For a permit, the embassy of {name.replace(/\.$/, "")} in your own country has the last word. Your ticks stay on this device.
      </p>
    </Panel>
  );
}
