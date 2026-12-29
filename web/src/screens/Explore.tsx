import { Link, useLocation } from "react-router";
import { Source, YearSelect } from "../components";
import type { Core } from "../lib/data";
import { DEFAULT_WEIGHTS, PILLARS, PILLAR_LABELS, rankRows } from "../lib/score";
import { SCORE_SOURCE, nameOf, scoreLabel, show, useChoices } from "../lib/view";
import AsiaMap from "./Map";

export default function Explore({ core }: { core: Core }) {
  const { params, weights, years, year, set } = useChoices(core);
  const { search } = useLocation();
  const selected = year("y", core.manifest.latest_year);
  const ranked = rankRows(core.scores.filter((r) => r.year === selected), weights);
  const percent = PILLARS.map((p) => Math.round(weights[p] * 100));
  const change = (index: number, value: number) =>
    set({ w: percent.map((v, i) => (i === index ? value : v)).join(",") });

  return (
    <>
      <h1>Explore 47 Asian countries</h1>
      {percent.every((v) => v === 0) && <p className="notice" role="status">Set at least one weight above zero.</p>}
      <div className="columns explore">
        <fieldset>
          <legend>What matters to you</legend>
          {PILLARS.map((p, i) => (
            <label key={p} className="slider">
              <span>{PILLAR_LABELS[p]}</span>
              <input type="range" min={0} max={100} step={5} value={percent[i]} onChange={(e) => change(i, Number(e.target.value))} />
              <output>{percent[i]}</output>
            </label>
          ))}
          <button type="button" onClick={() => set({ w: null })} disabled={PILLARS.every((p) => weights[p] === DEFAULT_WEIGHTS[p])}>
            Reset weights
          </button>
          <YearSelect years={years} value={selected} label="Year" onChange={(y) => set({ y: String(y) })} />
        </fieldset>
        <AsiaMap
          rows={ranked.map(({ iso3, overall, rank }) => ({ iso3, name: nameOf(core, iso3), overall, rank }))}
          solid={params.get("map") === "3d"}
          onSolid={(on) => set({ map: on ? "3d" : null })}
        />
        <section aria-labelledby="ranking">
          <h2 id="ranking">Ranking, {selected}</h2>
          <table>
            <thead><tr><th>Rank</th><th>Country</th><th>Score</th><th>Label</th></tr></thead>
            <tbody>
              {ranked.map((r) => (
                <tr key={r.iso3}>
                  <td>{r.rank ?? "Unranked"}</td>
                  <td><Link to={{ pathname: `/country/${r.iso3}`, search }}>{nameOf(core, r.iso3)}</Link></td>
                  <td>{r.overall === null ? "Not enough data" : show(r.overall)}</td>
                  <td>{scoreLabel(core, r.iso3, selected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Source source={SCORE_SOURCE} year={selected} label={ranked.some((r) => scoreLabel(core, r.iso3, selected) === "Estimated") ? "Estimated" : "Current"} />
        </section>
      </div>
    </>
  );
}
