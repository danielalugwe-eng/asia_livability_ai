import { Fragment } from "react";
import { Link, useLocation, useParams } from "react-router";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Bar, Dial, Panel, PillarIcon, Source } from "../components";
import Icon from "../Icon";
import { AXIS, GRID, LINE, TIP } from "../lib/chart";
import { loadCountry, useLoaded, type Core, type Country } from "../lib/data";
import { newestFigures } from "../lib/indicators";
import { PILLARS, PILLAR_LABELS, rankRows } from "../lib/score";
import { SCORE_SOURCE, factLabel, nameOf, scoreLabel, show, showDrafts, useChoices } from "../lib/view";
import { SmallGlobe } from "../Stage";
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
      <Panel icon="layers" title="Analysis" className="wide">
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
      </Panel>
      <Panel icon="landmark" title="History" className="wide">
        <Draft status={history.status}>
          <p>{history.text}</p>
          <ul>{history.sources.map((s) => <li key={s}><a href={s}>{s}</a></li>)}</ul>
        </Draft>
      </Panel>
      <Panel icon="book-open" title="Facts" className="wide">
        <dl className="facts">
          {Object.entries(country.facts).map(([key, f]) => (
            <div key={key}>
              <dt>{FACT_LABELS[key]}</dt>
              <dd>{f.value === null ? (f.status === "draft" && !showDrafts ? <em>Under review</em> : "Not available") : Array.isArray(f.value) ? f.value.join(", ") : f.value.toLocaleString("en", { maximumFractionDigits: 2 })}</dd>
              {f.source_url && (
                <dd className="source"><a href={f.source_url}>Source</a> · checked {f.checked} · <strong>{factLabel(f.next_check)}</strong></dd>
              )}
            </div>
          ))}
        </dl>
        {country.fun_facts.map((f) => (
          <Draft key={f.text} status={f.status}><p>{f.text} <a href={f.source_url}>Source</a></p></Draft>
        ))}
      </Panel>
    </>
  );
}

export default function CountryScreen({ core }: { core: Core }) {
  const iso3 = useParams().iso3!;
  const { weights } = useChoices(core);
  const { search } = useLocation();
  const written = useLoaded(() => loadCountry(iso3), iso3);
  const latest = core.manifest.latest_year;
  const mine = core.scores.filter((r) => r.iso3 === iso3 && r.year <= latest);
  if (!mine.length) return <p>There is no country with the code {iso3}.</p>;
  const row = rankRows(core.scores.filter((r) => r.year === latest), weights).find((r) => r.iso3 === iso3)!;
  const trend = rankRows(mine.map((r) => ({ ...r, iso3: String(r.year) })), weights)
    .map((r) => ({ year: Number(r.iso3), score: r.overall === null ? null : Number(r.overall.toFixed(1)) }))
    .sort((a, b) => a.year - b.year);
  const label = scoreLabel(core, iso3, latest);

  const figures = newestFigures(core, iso3);
  const name = nameOf(core, iso3);
  const withThis = (path: string) => {
    const next = new URLSearchParams(search);
    next.set("c", iso3);
    return { pathname: path, search: `?${next}` };
  };

  return (
    <>
      <div className="hero">
        <div>
          <p><Link to={{ pathname: "/", search }}>All countries</Link></p>
          <h1>{name}</h1>
          <div className="score">
            <Dial score={row.overall} />
            <div>
              <p className="rank">{row.rank === null ? "Unranked" : `Rank ${row.rank}`} in {latest}</p>
              <Source source={SCORE_SOURCE} year={latest} label={label} />
            </div>
          </div>
          <div className="actions">
            <Link className="button" to={withThis("/compare")}><Icon name="scale" /> Compare</Link>
            <Link className="button" to={withThis("/forecast")}><Icon name="trending-up" /> Forecast</Link>
            <Link className="button" to={withThis("/travel")}><Icon name="plane" /> Travel</Link>
          </div>
        </div>
        <SmallGlobe core={core} year={latest} weights={weights} codes={[iso3]} label={`Globe showing ${name}`} />
      </div>

      <div className="grid">
        <Panel icon="layers" title={`Five topics, ${latest}`}>
          <ul className="bars">
            {PILLARS.map((p) => (
              <li key={p}><PillarIcon pillar={p} /><span>{PILLAR_LABELS[p]}</span><Bar score={row.pillars[p]} /><b>{show(row.pillars[p])}</b></li>
            ))}
          </ul>
          <Source source={SCORE_SOURCE} year={latest} label={label} />
        </Panel>

        <Panel icon="trending-up" title="Score over time">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trend} margin={{ top: 8, right: 12, bottom: 0, left: -20 }} accessibilityLayer>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="year" {...AXIS} />
              <YAxis domain={[0, 100]} {...AXIS} />
              <Tooltip {...TIP} />
              <Line dataKey="score" name="Score" stroke={LINE} strokeWidth={2.5} dot={false} isAnimationActive={false} />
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
        </Panel>

        <Panel icon="history" title="How new is each figure?" className="wide">
          <p>These are the newest published figures behind the score. A figure counts for 3 years after its own year. After that it is left out.</p>
          <div className="scroll" tabIndex={0} role="region" aria-label="Newest figures">
            <table>
              <thead><tr><th>Figure</th><th>Newest value</th><th>Year</th><th>Counted since</th></tr></thead>
              <tbody>
                {PILLARS.map((p) => (
                  <Fragment key={p}>
                    <tr className="group"><th colSpan={4} scope="rowgroup"><PillarIcon pillar={p} /> {PILLAR_LABELS[p]}</th></tr>
                    {figures.filter((f) => f.pillar === p).map((f) => (
                      <tr key={f.code}>
                        <td>{f.name}</td>
                        {f.newest ? (
                          <><td>{f.newest.value!.toLocaleString("en", { maximumFractionDigits: 1 })} <small>{f.newest.unit}</small></td><td>{f.newest.year}</td><td>{f.first}</td></>
                        ) : (
                          <td colSpan={3}>{f.expired ? `Left out: the last figure is from ${f.expired}` : "Not available"}</td>
                        )}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <p className="source">When a figure starts partway through, the score can move in that year only because there is more to count.</p>
          <Source source={SCORE_SOURCE} year={latest} label={label} />
        </Panel>

        <Panel icon="users" title="Key figures" className="wide">
          <dl className="tiles">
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
        </Panel>

        {written.error ? <Problem message={written.error} /> : written.data ? <Written country={written.data} /> : written.data === null ? (
          <Panel icon="book-open" title="Analysis, history and currency" className="wide"><p>Not written yet for this country.</p></Panel>
        ) : <p>Loading…</p>}
      </div>
    </>
  );
}
