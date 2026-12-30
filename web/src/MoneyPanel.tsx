// Currency, exchange rate and the cost of living of one country.
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { Panel } from "./components";
import type { Core } from "./lib/data";
import { amount, basket, moneyOf, oneDollar, parseAmount, rateLabel, recent, type MoneyRow } from "./lib/money";
import { nameOf } from "./lib/view";
import { ITEMS, total } from "./lib/budget";

/** Two lines for the card on the map. */
export function MoneyLines({ core, iso3 }: { core: Core; iso3: string }) {
  const row = moneyOf(core, iso3);
  if (!row) return null;
  return (
    <dl className="money-lines">
      <div><dt>Currency</dt><dd>{row.currency}</dd></div>
      <div><dt>1 US dollar</dt><dd>{oneDollar(row)}</dd></div>
      <div><dt>What costs $100 in the US <small>average, whole country</small></dt><dd>{basket(row) ? <>{basket(row)} <small>in {row.prices!.year}</small></> : "Not available"}</dd></div>
    </dl>
  );
}

function Converter({ row }: { row: MoneyRow }) {
  const [text, setText] = useState("100");
  const value = parseAmount(text, row.code);
  return (
    <div className="converter">
      <label className="field"><span>Amount</span><input type="text" inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} /></label>
      <p role="status">
        {value !== null ? <>
          <span><b>{amount(value)}</b> US dollars = <b>{amount(value * row.rate!)}</b> {row.code}</span>
          <span><b>{amount(value)}</b> {row.code} = <b>{amount(value / row.rate!)}</b> US dollars</span>
        </> : "Type a number, zero or more."}
      </p>
    </div>
  );
}

function Exchange({ code }: { code: string }) {
  const next = new URLSearchParams(useLocation().search);
  next.set("ct", code);
  next.delete("cf");
  return <Link to={{ pathname: "/money", search: `?${next}` }}>Change euros, pounds or another currency</Link>;
}

/** The reader's own prices for one city. Our figures are averages and cannot give this. */
function Budget({ row }: { row: MoneyRow }) {
  const [typed, setTyped] = useState<Record<string, string>>({});
  const { sum, wrong } = total(typed, row.code);
  return (
    <details className="budget">
      <summary>My own budget for one month</summary>
      <p>Ask people in the exact city, then type real prices in {row.code}. Leave a line empty if it does not count for you.</p>
      <div className="converter">
        {ITEMS.map(([id, label]) => <label key={id} className="field"><span>{label}</span><input type="text" inputMode="decimal" autoComplete="off" value={typed[id] ?? ""} aria-invalid={wrong.includes(id)} onChange={(e) => setTyped({ ...typed, [id]: e.target.value })} /></label>)}
      </div>
      <p role="status">{wrong.length ? `Type a number, zero or more, for: ${ITEMS.filter(([id]) => wrong.includes(id)).map(([, label]) => label).join(", ")}.`
        : <>One month: <b>{amount(sum)}</b> {row.code}{row.rate !== null && row.code !== "USD" && <>, about <b>{amount(sum / row.rate)}</b> US dollars</>}</>}</p>
      <p className="source">Your numbers stay in this page. They are not saved or sent.</p>
    </details>
  );
}

export function MoneyPanel({ core, iso3 }: { core: Core; iso3: string }) {
  const row = moneyOf(core, iso3);
  if (!row) return <Panel icon="coins" title="Money and cost of living" className="wide"><p>Not available for this country.</p></Panel>;
  const { rates_date: day } = core.money!;
  const from = (year: number) => <dd className="source">Source: World Bank · {year} · <strong>{recent(core, year) ? "Current" : "Old figure"}</strong></dd>;
  return (
    <Panel icon="coins" title="Money and cost of living" className="wide">
      <p className="hint"><strong>Averages for the whole country, for the people who live there.</strong> A newcomer in a popular city or on a holiday island can pay much more.</p>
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
      {row.rate !== null && row.code !== "USD" && <><Converter row={row} /><p><Exchange code={row.code} /></p></>}
      <p className="source">
        These figures are averages for {nameOf(core, iso3)} and do not change the score. Big cities usually cost more. Banks and shops use their own exchange rates. A figure older than 5 years is not shown.
      </p>
      <Budget row={row} />
    </Panel>
  );
}
