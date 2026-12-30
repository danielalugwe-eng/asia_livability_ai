import { Fragment } from "react";
import { Link, useLocation, useParams } from "react-router";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Bar, Dial, Flag, Panel, PillarIcon, Source } from "../components";
import Icon from "../Icon";
import { AXIS, GRID, LINE, TIP } from "../lib/chart";
import { loadCountry, useLoaded, type Core, type Country } from "../lib/data";
import { COVERS, newestFigures, withoutCrime } from "../lib/indicators";
import { moneyOf } from "../lib/money";
import { PILLARS, PILLAR_LABELS, rankRows, type Weights } from "../lib/score";
import { reasons } from "../lib/shortlist";
import { SCORE_SOURCE, factLabel, nameOf, scoreLabel, show, showDrafts, useChoices } from "../lib/view";
import { MoneyPanel } from "../MoneyPanel";
import { SmallGlobe } from "../Stage";
import { CarePanel } from "../Care";
import { CulturePanel } from "../Culture";
import { LifePanel } from "../Life";
import { FoodPanel } from "../Food";
import { DecidePanel } from "../Decide";
import { Cover, Landmarks } from "../Story";
import { Problem } from "../App";
import Draft from "../Draft";

// Currency, exchange rate and price level have their own panel, with newer figures.
const FACT_LABELS: Record<string, string> = {
  capital: "Capital", population: "Population", area_km2: "Area (km²)", languages: "Official or main languages",
  hdi: "HDI",
};
const INDICATOR_FACTS = [
  ["SP.POP.TOTL", "Population", 0],
  ["UNDP.HDI", "Human Development Index", 3],
] as const;

/** What most people want first: what it looks like and where it comes from. */
function Portrait({ country }: { country: Country }) {
  const { history, places } = country;
  return (
    <>
      <Panel icon="history" title={<>Short history <Flag iso3={country.iso3} /></>} className="wide">
        <Draft status={history.status}>
          <p className="prose">{history.text}</p>
          <p className="source">Last checked on {history.checked}. Events after that day are not included.</p>
          <details>
            <summary>Sources</summary>
            <ul>{history.sources.map((s) => <li key={s}><a href={s}>{s}</a></li>)}</ul>
          </details>
        </Draft>
      </Panel>
      <Panel icon="landmark" title="Landmarks" className="wide">
        {places.length ? <>{places.some((p) => p.status === "draft") && <p><strong>Draft</strong></p>}<Landmarks country={country} /></> : <p><em>Under review</em></p>}
      </Panel>
    </>
  );
}

/** For countries without a written analysis: the same questions, answered from the figures alone. */
function Calculated({ core, iso3, weights }: { core: Core; iso3: string; weights: Weights }) {
  const { overall, good, bad, gaps } = reasons(core, weights, iso3);
  const missing = gaps.filter((g) => g !== moneyOf(core, iso3)?.note); // the money panel shows the note
  return (
    <>
      {overall === null && <p className="notice">Too few figures for a score. The topics below do not describe life in this country as a whole.</p>}
      <p>Calculated from the figures on this page, without anyone’s opinion. Ranks compare the countries that have a score for the topic. The figures do not show war, visas, jobs or how the law would treat you.</p>
      {([["Strengths", good], ["Weaknesses", bad], ["Missing", missing]] as const).map(([title, items]) => items.length > 0 && (
        <div key={title}>
          <h3>{title}</h3>
          <ul>{items.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      ))}
      <Source source={SCORE_SOURCE} year={core.manifest.latest_year} label={scoreLabel(core, iso3, core.manifest.latest_year)} />
    </>
  );
}

function Written({ core, weights, country }: { core: Core; weights: Weights; country: Country }) {
  const { analysis } = country;
  return (
    <>
      <Panel icon="layers" title={analysis.summary ? "Analysis" : "In short"} className="wide">
        {!analysis.summary ? <Calculated core={core} iso3={country.iso3} weights={weights} /> : <Draft status={analysis.status}>
          <p>{analysis.summary}</p>
          {([["Strengths", analysis.strengths], ["Weaknesses", analysis.weaknesses], ["What changed", analysis.what_changed], ["Uncertain", analysis.uncertain]] as const).map(
            ([title, items]) => items.length > 0 && (
              <div key={title}>
                <h3>{title}</h3>
                <ul>{items.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            ),
          )}
          <p className="source">Analysis run on {country.analysis_date}</p>
        </Draft>}
      </Panel>
      <Panel icon="book-open" title="Facts" className="wide">
        <dl className="facts">
          {Object.entries(country.facts).filter(([key]) => FACT_LABELS[key]).map(([key, f]) => (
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
    if (next.get("p") !== iso3) next.delete("at");
    next.set("p", iso3); // the map and Places open on this country too
    return { pathname: path, search: `?${next}` };
  };

  return (
    <>
      <div className="hero">
        <div>
          <p><Link to={{ pathname: "/", search }}>All countries</Link></p>
          <h1><Flag iso3={iso3} /> {name}</h1>
          <div className="score">
            <Dial score={row.overall} />
            <div>
              <p className="rank">{row.rank === null ? "Unranked" : `Rank ${row.rank}`} in {latest}</p>
              <Source source={SCORE_SOURCE} year={latest} label={label} />
            </div>
          </div>
          <p className="scope"><strong>One score for the whole country.</strong> It does not show war, visas, your chance of a job or how safe the roads are, and one city or island can differ a lot from another. <Link to={withThis("/travel")}>Find a city or island</Link></p>
          <div className="actions">
            <Link className="button" to={withThis("/compare")}><Icon name="scale" /> Compare</Link>
            <Link className="button" to={withThis("/forecast")}><Icon name="trending-up" /> Forecast</Link>
            <Link className="button" to={withThis("/travel")}><Icon name="map-pin" /> Places</Link>
          </div>
        </div>
        <SmallGlobe ready={Boolean(written.data || written.error)} core={core} year={latest} weights={weights} codes={[iso3]} label={`Globe showing ${name}`} />
      </div>
      {written.data && <Cover country={written.data} />}

      <div className="grid">
        {written.data && <Portrait country={written.data} />}
        <CarePanel iso3={iso3} />
        <CulturePanel iso3={iso3} />
        <LifePanel iso3={iso3} />
        <FoodPanel core={core} iso3={iso3} />
        <MoneyPanel key={`money-${iso3}`} core={core} iso3={iso3} />
        <DecidePanel key={iso3} iso3={iso3} name={name} places={withThis("/travel")} />
        <Panel icon="layers" title={`Five topics, ${latest}`}>
          <ul className="bars">
            {PILLARS.map((p) => (
              <li key={p}><PillarIcon pillar={p} /><span>{PILLAR_LABELS[p]}</span><Bar score={row.pillars[p]} /><b>{show(row.pillars[p])}</b>
                <small>Counts {p === "safety_infra" && withoutCrime(core).includes(iso3) ? "electricity and internet users. There is no recent homicide figure" : COVERS[p].counts}. Not {COVERS[p].not}.</small></li>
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

        {written.error ? <Problem message={written.error} /> : written.data ? <Written core={core} weights={weights} country={written.data} /> : written.data === null ? (
          <Panel icon="book-open" title="History and landmarks" className="wide"><p>Not written yet for this country.</p></Panel>
        ) : <p>Loading…</p>}
      </div>
    </>
  );
}
