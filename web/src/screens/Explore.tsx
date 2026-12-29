import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { Bar, Legend, PILLAR_ICONS, PillarIcon, Source } from "../components";
import Icon from "../Icon";
import type { Core } from "../lib/data";
import { still, useSlide } from "../lib/motion";
import { DEFAULT_WEIGHTS, PILLARS, PILLAR_LABELS, rankRows, type Pillar } from "../lib/score";
import { SCORE_SOURCE, nameOf, scoreLabel, show, useChoices } from "../lib/view";
import AsiaMap from "./Map";

const ONE_YEAR = 550; // milliseconds

function PlayBar({ years, year, onYear }: { years: number[]; year: number; onYear: (year: number) => void }) {
  const [playing, setPlaying] = useState(false);
  const last = years.at(-1)!;
  useEffect(() => {
    if (!playing) return;
    if (year >= last) { setPlaying(false); return; }
    const timer = setTimeout(() => onYear(year + 1), ONE_YEAR);
    return () => clearTimeout(timer);
  }, [playing, year]);
  const press = () => {
    if (still()) onYear(year >= last ? years[0] : year + 1); // one step for each press
    else {
      if (!playing && year >= last) onYear(years[0]);
      setPlaying(!playing);
    }
  };
  return (
    <div className="play" role="group" aria-label="Move through time">
      <button type="button" className="main" onClick={press}>
        <Icon name={playing ? "pause" : "play"} /> {playing ? "Pause" : still() ? "Next year" : `Play ${years[0]}–${last}`}
      </button>
      <input type="range" aria-label="Year" min={years[0]} max={last} value={year} onChange={(e) => { setPlaying(false); onYear(Number(e.target.value)); }} />
      <output>{year}</output>
    </div>
  );
}

/** The countries waiting to be compared. */
function Tray({ core, codes, onChange }: { core: Core; codes: string[]; onChange: (codes: string[]) => void }) {
  const { search } = useLocation();
  const next = new URLSearchParams(search);
  next.delete("n"); // the number of boxes follows the number of countries
  next.delete("mode");
  return (
    <div className="tray" role="group" aria-label="Countries to compare">
      {codes.map((c) => (
        <button key={c} type="button" aria-label={`Remove ${nameOf(core, c)} from compare`} onClick={() => onChange(codes.filter((o) => o !== c))}>{nameOf(core, c)} <Icon name="x" size={16} /></button>
      ))}
      {codes.length > 1 ? <Link className="button main" to={{ pathname: "/compare", search: `?${next}` }}><Icon name="scale" /> Compare {codes.length} countries</Link> : <p className="hint">Add 1 more to compare.</p>}
    </div>
  );
}

export default function Explore({ core }: { core: Core }) {
  const { params, weights, years, year, set, chosen } = useChoices(core);
  const { search } = useLocation();
  const [hovered, setHovered] = useState<string | null>(null);
  const [wide] = useState(() => matchMedia("(min-width: 900px)").matches);
  const latest = core.manifest.latest_year;
  const selected = year("y", latest);
  const ranked = rankRows(core.scores.filter((r) => r.year === selected), weights);
  const picked = ranked.some((r) => r.iso3 === params.get("p")) ? params.get("p") : null;
  const by = PILLARS.find((p) => p === params.get("by")) ?? null;
  const percent = PILLARS.map((p) => Math.round(weights[p] * 100));
  const change = (index: number, value: number) =>
    set({ w: percent.map((v, i) => (i === index ? value : v)).join(",") });
  const compared = chosen.slice(0, 4);
  const onCompare = (codes: string[]) => set({ c: codes.join(",") || null, n: null });
  const list = useRef<HTMLTableSectionElement>(null);
  useSlide(list);
  const choices: [Pillar | null, string][] = [[null, "Overall"], ...PILLARS.map((p): [Pillar, string] => [p, PILLAR_LABELS[p]])];

  return (
    <div className="explore">
      <section className={picked ? "world busy" : "world"}>
        <div className="intro">
          <h1>How good is life across Asia?</h1>
          <p>{new Set(core.scores.map((r) => r.iso3)).size} countries and territories, scored from 0 to 100 on health, income, schooling, clean air and safety.</p>
        </div>
        <AsiaMap
          core={core}
          rows={ranked.map((r) => ({ ...r, name: nameOf(core, r.iso3) }))}
          by={by}
          year={selected}
          flat={params.get("map") === "flat"}
          onFlat={(on) => set({ map: on ? "flat" : null })}
          picked={picked}
          onPick={(p) => set({ p })}
          hovered={hovered}
          onHover={setHovered}
          compared={compared}
          onCompare={onCompare}
        />
        <div className="deck">
          {compared.length > 0 && <Tray core={core} codes={compared} onChange={onCompare} />}
          <PlayBar years={years.filter((y) => y <= latest)} year={selected} onYear={(y) => set({ y: y === latest ? null : String(y) })} />
          <div className="chips" role="group" aria-label="Colour shows">
            <span aria-hidden="true">Colour shows</span>
            {choices.map(([p, text]) => (
              <button key={text} type="button" aria-pressed={by === p} onClick={() => set({ by: p })}><Icon name={p ? PILLAR_ICONS[p] : "layers"} size={18} /> {p === "safety_infra" ? "Safety" : text}</button>
            ))}
          </div>
          <Legend of={by ? PILLAR_LABELS[by] : "Overall"} />
          <p className="source">
            Height always shows the overall score. Muted land is not scored. Borders are for illustration and imply no position on disputed areas. Shapes: Natural Earth (public domain).
          </p>
        </div>
      </section>

      <aside>
        {percent.every((v) => v === 0) && <p className="notice" role="status">Set at least one weight above zero.</p>}
        <details className="panel" open={wide}>
          <summary><Icon name="sliders-horizontal" /> What matters to you?</summary>
          <p className="hint">Slide a topic up if you care about it more. The globe and the ranking change at once.</p>
          {PILLARS.map((p, i) => (
            <label key={p} className="slider">
              <PillarIcon pillar={p} />
              <span>{PILLAR_LABELS[p]}</span>
              <input type="range" min={0} max={100} step={5} value={percent[i]} onChange={(e) => change(i, Number(e.target.value))} />
              <output>{percent[i]}</output>
            </label>
          ))}
          <button type="button" onClick={() => set({ w: null })} disabled={PILLARS.every((p) => weights[p] === DEFAULT_WEIGHTS[p])}>
            <Icon name="rotate-ccw" /> Reset weights
          </button>
        </details>
        <section className="panel" aria-labelledby="ranking">
          <h2 id="ranking"><Icon name="trophy" /> Ranking, {selected}</h2>
          <table className="ranking">
            <thead><tr><th>Rank</th><th>Country</th><th>Score</th><th>Label</th></tr></thead>
            <tbody ref={list}>
              {ranked.map((r) => (
                <tr key={r.iso3} data-id={r.iso3} className={r.iso3 === picked ? "picked" : undefined} onPointerEnter={() => setHovered(r.iso3)} onPointerLeave={() => setHovered(null)}>
                  <td>{r.rank ?? "Unranked"}</td>
                  <td><Link to={{ pathname: `/country/${r.iso3}`, search }}>{nameOf(core, r.iso3)}</Link></td>
                  <td>{r.overall === null ? "Not enough data" : <>{show(r.overall)}<Bar score={r.overall} /></>}</td>
                  <td>{scoreLabel(core, r.iso3, selected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Source source={SCORE_SOURCE} year={selected} label={ranked.some((r) => scoreLabel(core, r.iso3, selected) === "Estimated") ? "Estimated" : "Current"} />
          <p className="source">“Estimated” means at least one figure is carried forward or filled in between two published years.</p>
        </section>
      </aside>
    </div>
  );
}
