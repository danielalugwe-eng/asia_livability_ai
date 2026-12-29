import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CountrySelect, Source } from "../components";
import type { Core } from "../lib/data";
import { nameOf, show, useChoices } from "../lib/view";

const METHODS = { no_change: "No change", damped_trend: "Damped trend", ridge: "Ridge regression" };

export default function Forecast({ core }: { core: Core }) {
  const { set, chosen } = useChoices(core);
  const iso3 = chosen[0] ?? "";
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
      <CountrySelect core={core} value={iso3} label="Country" onChange={(v) => set({ c: v || null })} />
      <p>Forecasts use the default weights. They are estimates, not promises.</p>
      {test?.range_coverage != null && (
        <p className="notice">
          The range was meant to hold the real value about 80% of the time. In tests on past years it did so{" "}
          {Math.round(test.range_coverage * 100)}% of the time.{test.range_coverage < 0.75 && " Read it as too narrow."}
        </p>
      )}
      {!iso3 ? <p>Choose a country.</p> : !future.some((r) => r.middle !== null) ? (
        <p>Not enough data to forecast {nameOf(core, iso3)}.</p>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -20 }} accessibilityLayer>
              <CartesianGrid stroke="#e1e0d9" vertical={false} />
              <XAxis dataKey="year" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Area dataKey="range" name="Range" fill="#9ec5f4" fillOpacity={0.5} stroke="none" isAnimationActive={false} />
              <Line dataKey="actual" name="Actual" stroke="#2a78d6" strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line dataKey="middle" name="Forecast" stroke="#2a78d6" strokeWidth={2} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
          <p>Solid line: actual. Dashed line: forecast. Shaded area: range.</p>
          <p>Method: <strong>{METHODS[future[0].method]}</strong></p>
          <table>
            <thead><tr><th>Year</th><th>Middle</th><th>Low</th><th>High</th><th>Past error</th></tr></thead>
            <tbody>
              {future.map((r) => (
                <tr key={r.year}><td>{r.year}</td><td>{show(r.middle)}</td><td>{show(r.low)}</td><td>{show(r.high)}</td><td>{show(r.past_error)}</td></tr>
              ))}
            </tbody>
          </table>
          <Source source="Model on World Bank and UNDP data" year={`${latest + 1}–${latest + 5}`} label="Estimated" />
        </>
      )}
    </>
  );
}
