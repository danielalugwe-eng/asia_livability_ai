import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CountrySelect, Panel, Source } from "../components";
import { AXIS, GRID, LINE, TIP } from "../lib/chart";
import type { Core } from "../lib/data";
import { DEFAULT_WEIGHTS } from "../lib/score";
import { nameOf, show, useChoices } from "../lib/view";
import { SmallGlobe } from "../Stage";

const EXAMPLE = "VNM"; // shown until the reader chooses, so the screen is never empty
const METHODS = { no_change: "No change", damped_trend: "Damped trend", ridge: "Ridge regression" };

export default function Forecast({ core }: { core: Core }) {
  const { set, chosen } = useChoices(core);
  const iso3 = chosen[0] ?? (core.scores.some((r) => r.iso3 === EXAMPLE) ? EXAMPLE : "");
  const latest = core.manifest.latest_year;
  const past = core.scores.filter((r) => r.iso3 === iso3 && r.year <= latest);
  const future = core.forecasts.filter((r) => r.iso3 === iso3);
  const data = [
    ...past.map((r) => ({ year: r.year, actual: r.overall })),
    ...future.map((r) => ({ year: r.year, middle: r.middle, range: r.low === null ? null : [r.low, r.high] })),
  ];
  const test = core.manifest.forecast_test;

  return (
    <>
      <h1>Forecast</h1>
      <p className="lead">Where could a country’s score go in the next five years?</p>
      <CountrySelect core={core} value={iso3} label="Country" onChange={(v) => set({ c: v || null })} />
      <p className="hint">Forecasts use the default weights. They are estimates, not promises.</p>
      {test?.range_coverage != null && (
        <p className="notice">
          The range was meant to hold the real value about 80% of the time. In tests on past years it did so{" "}
          {Math.round(test.range_coverage * 100)}% of the time.{test.range_coverage < 0.75 && " Read it as too narrow."}
          {test.average_error?.[test.method] != null && ` The forecast missed by ${test.average_error[test.method].toFixed(1)} points on average, against ${test.average_error.no_change.toFixed(1)} for assuming no change. The tests used figures that were published later, so real errors are probably larger.`}
        </p>
      )}
      {!iso3 ? <p className="hint">Choose a country.</p> : !future.some((r) => r.middle !== null) ? (
        <p>Not enough data to forecast {nameOf(core, iso3)}.</p>
      ) : (
        <div className="grid">
          <Panel icon="trending-up" title={`${nameOf(core, iso3)}, ${past[0].year} to ${latest + 5}`}>
          <ResponsiveContainer width="100%" height={320}>
            <ComposedChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -20 }} accessibilityLayer>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="year" {...AXIS} />
              <YAxis domain={[0, 100]} {...AXIS} />
              <Tooltip {...TIP} />
              <Area dataKey="range" name="Range" fill={LINE} fillOpacity={0.25} stroke="none" isAnimationActive={false} />
              <Line dataKey="actual" name="Score so far" stroke={LINE} strokeWidth={2.5} dot={false} isAnimationActive={false} />
              <Line dataKey="middle" name="Forecast" stroke="#FFB08C" strokeWidth={2.5} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
          <ul className="legend"><li><span className="solid-line" />Score so far</li><li><span className="dash-line" />Forecast</li><li><span className="band" />Likely range</li></ul>
          <p>Method: <strong>{METHODS[future[0].method]}</strong></p>
          </Panel>
          <SmallGlobe core={core} year={latest} weights={DEFAULT_WEIGHTS} codes={[iso3]} label={`Globe showing ${nameOf(core, iso3)}`} />
          <Panel icon="layers" title="Exact numbers" className="wide">
          <div className="scroll" tabIndex={0} role="region" aria-label="Forecast table">
          <table>
            <thead><tr><th>Year</th><th>Middle</th><th>Low</th><th>High</th><th>Past error</th></tr></thead>
            <tbody>
              {future.map((r) => (
                <tr key={r.year}><td>{r.year}</td><td>{show(r.middle)}</td><td>{show(r.low)}</td><td>{show(r.high)}</td><td>{show(r.past_error)}</td></tr>
              ))}
            </tbody>
          </table>
          </div>
          <Source source="Model on World Bank and UNDP data" year={`${latest + 1}–${latest + 5}`} label="Estimated" />
          </Panel>
        </div>
      )}
    </>
  );
}
