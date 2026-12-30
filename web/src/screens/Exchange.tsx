// From any currency to any other. The rates come once a day, so the page always says from which day.
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { Panel } from "../components";
import Icon from "../Icon";
import type { Core } from "../lib/data";
import { coins, convert, rule, type Coin } from "../lib/exchange";
import { amount, moneyOf, parseAmount, rateLabel } from "../lib/money";
import { useChoices } from "../lib/view";

function Choose({ all, value, label, onChange }: { all: Coin[]; value: string; label: string; onChange: (code: string) => void }) {
  const lines = (popular: boolean) => all.filter((c) => c.popular === popular).map((c) => <option key={c.code} value={c.code}>{c.name} ({c.code})</option>);
  return (
    <label className="field"><span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <optgroup label="Popular">{lines(true)}</optgroup>
        <optgroup label="Asia">{lines(false)}</optgroup>
      </select>
    </label>
  );
}

function Rule({ from, to }: { from: Coin; to: Coin }) {
  return (
    <table>
      <thead><tr><th scope="col">{from.code}</th><th scope="col">{to.code}</th></tr></thead>
      <tbody>{rule(from, to).map((n) => <tr key={n}><td>{amount(n)}</td><td>{amount(convert(n, from, to)!)}</td></tr>)}</tbody>
    </table>
  );
}

export default function Exchange({ core }: { core: Core }) {
  const { params, set, chosen } = useChoices(core);
  const { search } = useLocation();
  const all = coins(core);
  const coin = (code: string | null | undefined) => all.find((c) => c.code === code);
  const here = moneyOf(core, params.get("p") ?? chosen[0] ?? "");
  const [text, setText] = useState(() => params.get("amt") ?? "100");
  if (!core.money) return <><h1>Currency calculator</h1><p className="notice">The exchange rates could not be loaded. Try again later.</p></>;
  const from = coin(params.get("cf")) ?? coin("USD")!;
  const to = coin(params.get("ct")) ?? (here && here.code !== from.code ? coin(here.code)! : coin(from.code === "IDR" ? "USD" : "IDR")!);
  const value = parseAmount(text, from.code);
  const result = value === null ? null : convert(value, from, to);
  const day = core.money.rates_date;
  const missing = [from, to].filter((c) => c.rate === null);
  return (
    <>
      <h1>Currency calculator</h1>
      <p className="lead">From dollars, euros, pounds and other popular money to every Asian currency on this site, and back.</p>
      <Panel icon="coins" title="How much is it?" className="exchange">
        <div className="converter">
          <label className="field"><span>Amount</span><input type="text" inputMode="decimal" autoComplete="off" value={text} aria-invalid={value === null}
            onChange={(e) => { setText(e.target.value); if (parseAmount(e.target.value, from.code) !== null) set({ amt: e.target.value }); }} /></label>
          <Choose all={all} value={from.code} label="From" onChange={(code) => set({ cf: code, ct: code === to.code ? from.code : to.code })} />
          <button type="button" onClick={() => set({ cf: to.code, ct: from.code })}><Icon name="rotate-cw" /> Swap</button>
          <Choose all={all} value={to.code} label="To" onChange={(code) => set({ ct: code, cf: code === from.code ? to.code : from.code })} />
        </div>
        <p role="status" className="result">{missing.length ? `We show no result: ${missing.map((c) => `there is no reliable public rate for the ${c.name}`).join(", and ")}.`
          : value === null ? "Type a number, zero or more."
          : <><span>{amount(value)} {from.code} =</span> <b>{amount(result!)} {to.code}</b></>}</p>
        {!missing.length && from.code !== to.code && <p className="hint">1 {from.code} = {amount(convert(1, from, to)!)} {to.code} · 1 {to.code} = {amount(convert(1, to, from)!)} {from.code}</p>}
        {[from, to].filter((c, i, both) => both.indexOf(c) === i).flatMap((c) => c.notes.map((note) => <p key={c.code + note} className="notice"><strong>{c.name}:</strong> {note}</p>))}
        {[from, to].some((c) => c.where.length > 0) && <p className="hint">Used in: {[from, to].filter((c) => c.where.length).map((c) => `${c.name} in ${c.where.map((w) => w.replace(/\.$/, "")).join(" and ")}`).join("; ")}.</p>}
        <p className="source">Source: <a href={`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${day}/v1/currencies/usd.json`}>currency-api</a> · rates of {day} · <strong>{rateLabel(day)}</strong>. This is the middle rate. A bank, a card or an exchange office gives you less and may add a fee, so ask for the final amount first.</p>
      </Panel>
      {!missing.length && from.code !== to.code && (
        <Panel icon="list-checks" title="To keep in your head">
          <div className="rules"><Rule from={from} to={to} /><Rule from={to} to={from} /></div>
        </Panel>
      )}
      <p className="hint">Want to know what life costs there? <Link to={{ pathname: "/compare", search }}>Compare prices between countries</Link>.</p>
    </>
  );
}
