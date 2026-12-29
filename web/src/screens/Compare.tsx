import { useId } from "react";
import { Bar, CountrySelect, Legend, Panel, PillarIcon, Source, YearSelect } from "../components";
import type { Core } from "../lib/data";
import { PILLARS, PILLAR_LABELS, overallScore, type Pillar } from "../lib/score";
import { SmallGlobe } from "../Stage";
import { SCORE_SOURCE, nameOf, scoreLabel, show, useChoices } from "../lib/view";

export default function Compare({ core }: { core: Core }) {
  const { params, set, weights, years, year, chosen } = useChoices(core);
  const id = useId();
  const then = params.get("mode") === "then";
  const latest = core.manifest.latest_year;
  const selected = year("y", latest);
  const earlier = year("y0", years[0]);
  const columns = then
    ? (chosen[0] ? [earlier, selected].map((y) => ({ iso3: chosen[0], year: y })) : [])
    : chosen.slice(0, 4).map((iso3) => ({ iso3, year: selected }));
  const rows = columns.map((c) => {
    const row = core.scores.find((r) => r.iso3 === c.iso3 && r.year === c.year);
    return { ...c, pillars: row?.pillars, overall: row ? overallScore(row.pillars, weights) : null };
  });
  const pick = (index: number, iso3: string) => {
    const next = [...chosen];
    next[index] = iso3;
    set({ c: next.filter(Boolean).join(",") || null });
  };

  return (
    <>
      <h1>Compare</h1>
      <p className="lead">Put countries side by side, or one country beside its own past.</p>
      <fieldset className="panel choose">
        <legend>What to compare</legend>
        <label className="pill"><input type="radio" name={id} checked={!then} onChange={() => set({ mode: null })} /> Countries in the same year</label>
        <label className="pill"><input type="radio" name={id} checked={then} onChange={() => set({ mode: "then" })} /> One country, then and now</label>
        {Array.from({ length: then ? 1 : Math.min(4, chosen.length + 1) }, (_, i) => (
          <CountrySelect key={i} core={core} value={chosen[i] ?? ""} label={`Country ${i + 1}`} onChange={(v) => pick(i, v)} />
        ))}
        {then && <YearSelect years={years} value={earlier} label="Then" onChange={(y) => set({ y0: String(y) })} />}
        <YearSelect years={years} value={selected} label={then ? "Now" : "Year"} onChange={(y) => set({ y: String(y) })} />
      </fieldset>
      {rows.length < 2 ? <p className="hint">Choose {then ? "a country" : "at least two countries"}.</p> : (
        <div className="grid">
          <Panel icon="scale" title="Side by side">
            {([["Overall", null], ...PILLARS.map((p) => [PILLAR_LABELS[p], p])] as [string, Pillar | null][]).map(([text, p]) => (
              <div key={text} className="versus">
                <h3>{p && <PillarIcon pillar={p} />} {text}</h3>
                <ul className="bars">
                  {rows.map((r) => {
                    const score = p ? r.pillars?.[p] ?? null : r.overall;
                    return <li key={r.iso3 + r.year}><span>{then ? r.year : nameOf(core, r.iso3)}</span><Bar score={score} /><b>{show(score)}</b></li>;
                  })}
                </ul>
              </div>
            ))}
            <Legend of="Scores" />
          </Panel>
          <SmallGlobe core={core} year={selected} weights={weights} codes={rows.map((r) => r.iso3)} label={`Globe showing ${[...new Set(rows.map((r) => nameOf(core, r.iso3)))].join(", ")}`} />
          <Panel icon="layers" title="Exact numbers" className="wide">
          <div className="scroll" tabIndex={0} role="region" aria-label="Comparison table">
            <table>
              <thead>
                <tr><th>Measure</th>{rows.map((r) => <th key={r.iso3 + r.year}>{nameOf(core, r.iso3)} {r.year}</th>)}</tr>
              </thead>
              <tbody>
                <tr><th scope="row">Overall</th>{rows.map((r) => <td key={r.iso3 + r.year}>{r.overall === null ? "Not enough data" : show(r.overall)}</td>)}</tr>
                {PILLARS.map((p) => (
                  <tr key={p}><th scope="row">{PILLAR_LABELS[p]}</th>{rows.map((r) => <td key={r.iso3 + r.year}>{show(r.pillars?.[p] ?? null)}</td>)}</tr>
                ))}
                <tr><th scope="row">Label</th>{rows.map((r) => <td key={r.iso3 + r.year}>{scoreLabel(core, r.iso3, r.year)}</td>)}</tr>
              </tbody>
            </table>
          </div>
          <Source source={SCORE_SOURCE} year={then ? `${earlier} and ${selected}` : selected} label={rows.some((r) => scoreLabel(core, r.iso3, r.year) === "Estimated") ? "Estimated" : "Current"} />
          </Panel>
        </div>
      )}
    </>
  );
}
