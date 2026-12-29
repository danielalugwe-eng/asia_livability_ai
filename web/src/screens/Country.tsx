import { useParams } from "react-router";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Source } from "../components";
import { loadCountry, useLoaded, type Core, type Country } from "../lib/data";
import { PILLARS, PILLAR_LABELS, rankRows } from "../lib/score";
import { SCORE_SOURCE, factLabel, nameOf, scoreLabel, show, showDrafts, useChoices } from "../lib/view";
import { Problem } from "../App";
import Draft from "../Draft";

const FACT_LABELS: Record<string, string> = {
  capital: "Capital", population: "Population", area_km2: "Area (km²)", languages: "Languages",
  currency: "Currency", exchange_rate: "Exchange rate", price_level: "Price level", hdi: "HDI",
};
const INDICATOR_FACTS = [
  ["SP.POP.TOTL", "Population", 0],
  ["PA.NUS.GDP.PLI", "Price level (United States = 100)", 1],
  ["UNDP.HDI", "Human Development Index", 3],
] as const;

function Written({ country }: { country: Country }) {
  const { analysis, history } = country;
  return (
    <>
      <section>
        <h2>Analysis</h2>
        <Draft status={analysis.status}>
          <p>{analysis.summary}</p>
          {([["Strengths", analysis.strengths], ["Weaknesses", analysis.weaknesses], ["What changed", analysis.what_changed], ["Uncertain", analysis.uncertain]] as const).map(
            ([title, items]) => items.length > 0 && (
              <div key={title}>
                <h3>{title}</h3>
                <ul>{items.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            ),
          )}
        </Draft>
        <p className="source">Analysis run on {country.analysis_date}</p>
      </section>
      <section>
        <h2>History</h2>
        <Draft status={history.status}>
          <p>{history.text}</p>
          <ul>{history.sources.map((s) => <li key={s}><a href={s}>{s}</a></li>)}</ul>
        </Draft>
      </section>
      <section>
        <h2>Facts</h2>
        <dl>
          {Object.entries(country.facts).map(([key, f]) => (
            <div key={key}>
              <dt>{FACT_LABELS[key]}</dt>
              <dd>{f.value === null ? (f.status === "draft" && !showDrafts ? <em>Under review</em> : "Not available") : Array.isArray(f.value) ? f.value.join(", ") : f.value}</dd>
              {f.source_url && (
                <dd className="source"><a href={f.source_url}>Source</a> · checked {f.checked} · <strong>{factLabel(f.next_check)}</strong></dd>
              )}
            </div>
          ))}
        </dl>
        {country.fun_facts.map((f) => (
          <Draft key={f.text} status={f.status}><p>{f.text} <a href={f.source_url}>Source</a></p></Draft>
        ))}
      </section>
    </>
  );
}

export default function CountryScreen({ core }: { core: Core }) {
  const iso3 = useParams().iso3!;
  const { weights } = useChoices(core);
  const written = useLoaded(() => loadCountry(iso3), iso3);
  const latest = core.manifest.latest_year;
  const mine = core.scores.filter((r) => r.iso3 === iso3 && r.year <= latest);
  const omitted = core.quality.omitted.filter((o) => o.iso3 === iso3);
  if (!mine.length) return <p>There is no country with the code {iso3}.</p>;
  const row = rankRows(core.scores.filter((r) => r.year === latest), weights).find((r) => r.iso3 === iso3)!;
  const trend = rankRows(mine.map((r) => ({ ...r, iso3: String(r.year) })), weights)
    .map((r) => ({ year: Number(r.iso3), score: r.overall === null ? null : Number(r.overall.toFixed(1)) }))
    .sort((a, b) => a.year - b.year);
  const label = scoreLabel(core, iso3, latest);

  return (
    <>
      <h1>{nameOf(core, iso3)}</h1>
      <p className="hero">{row.overall === null ? "Not enough data" : show(row.overall)}</p>
      <p>{row.rank === null ? "Unranked" : `Rank ${row.rank}`} in {latest}</p>
      <Source source={SCORE_SOURCE} year={latest} label={label} />

      <section>
        <h2>Pillars, {latest}</h2>
        <ul className="bars">
          {PILLARS.map((p) => (
            <li key={p}>
              <span>{PILLAR_LABELS[p]}</span>
              <span className="track"><span style={{ width: `${row.pillars[p] ?? 0}%` }} /></span>
              <span>{show(row.pillars[p])}</span>
            </li>
          ))}
        </ul>
        {omitted.length > 0 && (
          <p>
            Left out of this country’s score because the last figure is too old:{" "}
            {omitted.map((o) => `${o.name.toLowerCase()} (${o.last_year})`).join(", ")}.
          </p>
        )}
        <Source source={SCORE_SOURCE} year={latest} label={label} />
      </section>

      <section>
        <h2>Score over time</h2>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={trend} margin={{ top: 8, right: 12, bottom: 0, left: -20 }} accessibilityLayer>
            <CartesianGrid stroke="#e1e0d9" vertical={false} />
            <XAxis dataKey="year" />
            <YAxis domain={[0, 100]} />
            <Tooltip />
            <Line dataKey="score" name="Score" stroke="#2a78d6" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
        <details>
          <summary>Show as a table</summary>
          <table>
            <thead><tr><th>Year</th><th>Score</th></tr></thead>
            <tbody>{trend.map((t) => <tr key={t.year}><td>{t.year}</td><td>{show(t.score)}</td></tr>)}</tbody>
          </table>
        </details>
        <Source source={SCORE_SOURCE} year={`${trend[0].year}–${latest}`} label="Estimated" />
      </section>

      <section>
        <h2>Key figures</h2>
        <dl>
          {INDICATOR_FACTS.map(([code, title, digits]) => {
            const last = core.indicators.filter((r) => r.iso3 === iso3 && r.indicator === code && r.value !== null).at(-1);
            return (
              <div key={code}>
                <dt>{title}</dt>
                <dd>{last ? last.value!.toLocaleString("en", { maximumFractionDigits: digits }) : "Not available"}</dd>
                {last && <dd className="source">Source: {last.source} · {last.year} · <strong>{last.status === "real" ? "Current" : "Estimated"}</strong></dd>}
              </div>
            );
          })}
        </dl>
      </section>

      {written.error ? <Problem message={written.error} /> : written.data ? <Written country={written.data} /> : written.data === null ? (
        <section><h2>Analysis, history and currency</h2><p>Not written yet for this country.</p></section>
      ) : <p>Loading…</p>}
    </>
  );
}
