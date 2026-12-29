// Currency, exchange rate and the cost of living of one country.
import { useState } from "react";
import { Panel } from "./components";
import type { Core } from "./lib/data";
import { amount, basket, moneyOf, oneDollar, rateLabel, recent, type MoneyRow } from "./lib/money";
import { nameOf } from "./lib/view";

/** Two lines for the card on the map. */
export function MoneyLines({ core, iso3 }: { core: Core; iso3: string }) {
  const row = moneyOf(core, iso3);
  if (!row) return null;
  return (
    <dl className="money-lines">
      <div><dt>Currency</dt><dd>{row.currency}</dd></div>
      <div><dt>1 US dollar</dt><dd>{oneDollar(row)}</dd></div>
      <div><dt>What costs $100 in the US</dt><dd>{basket(row) ? <>{basket(row)} <small>in {row.prices!.year}</small></> : "Not available"}</dd></div>
    </dl>
  );
}

function Converter({ row }: { row: MoneyRow }) {
  const [text, setText] = useState("100");
  const value = Number(text);
  const valid = text.trim() !== "" && Number.isFinite(value) && value >= 0;
  return (
    <div className="converter">
      <label className="field"><span>Amount</span><input type="number" inputMode="decimal" min={0} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <p role="status">
        {valid ? <>
          <span><b>{amount(value)}</b> US dollars = <b>{amount(value * row.rate!)}</b> {row.code}</span>
          <span><b>{amount(value)}</b> {row.code} = <b>{amount(value / row.rate!)}</b> US dollars</span>
        </> : "Type a number, zero or more."}
      </p>
    </div>
  );
}

export function MoneyPanel({ core, iso3 }: { core: Core; iso3: string }) {
  const row = moneyOf(core, iso3);
  if (!row) return <Panel icon="coins" title="Money and cost of living" className="wide"><p>Not available for this country.</p></Panel>;
  const { rates_date: day } = core.money!;
  const from = (year: number) => <dd className="source">Source: World Bank · {year} · <strong>{recent(core, year) ? "Current" : "Old figure"}</strong></dd>;
  return (
    <Panel icon="coins" title="Money and cost of living" className="wide">
      <dl className="tiles">
        <div>
          <dt>Currency</dt>
          <dd>{row.currency}</dd>
          <dd className="source">Code {row.code}{row.also.length > 0 && <> · also used: {row.also.join(", ")}</>}</dd>
        </div>
        <div>
          <dt>1 US dollar buys</dt>
          <dd>{oneDollar(row)}</dd>
          {row.rate !== null && <dd className="source">Source: <a href={`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${day}/v1/currencies/usd.json`}>currency-api</a> · {day} · <strong>{rateLabel(day)}</strong></dd>}
        </div>
        <div>
          <dt>What costs $100 in the US costs here</dt>
          <dd>{basket(row) ?? "Not available"}</dd>
          {row.prices && from(row.prices.year)}
        </div>
        <div>
          <dt>Prices in one year</dt>
          <dd>{row.inflation ? `${row.inflation.value < 0 ? "Down" : "Up"} ${Math.abs(row.inflation.value)}%` : "Not available"}</dd>
          {row.inflation && from(row.inflation.year)}
        </div>
        <div>
          <dt>Cheapest healthy food, one person for a day</dt>
          <dd>{row.food ? `$${row.food.value.toFixed(2)}` : "Not available"}</dd>
          {row.food && from(row.food.year)}
        </div>
      </dl>
      {row.note && <p className="notice">{row.note}</p>}
      {row.rate !== null && row.code !== "USD" && <Converter row={row} />}
      <p className="source">
        These figures are averages for {nameOf(core, iso3)} and do not change the score. Big cities usually cost more. Banks and shops use their own exchange rates. A figure older than 5 years is not shown.
      </p>
    </Panel>
  );
}
