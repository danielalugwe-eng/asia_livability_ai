import { useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { Dial, Panel, Source } from "../components";
import { CareLevel } from "../Care";
import Icon from "../Icon";
import type { Core } from "../lib/data";
import { asText, choices, shortlist, WARNING, type Suggestion } from "../lib/shortlist";
import { SCORE_SOURCE, nameOf, scoreLabel, useChoices } from "../lib/view";
import { SmallGlobe } from "../Stage";
import { FindTabs } from "../Tabs";
import { WeightSliders } from "../Weights";

const LIMITS = [30, 40, 50, 60, 80];

function Reasons({ title, items, icon }: { title: string; items: string[]; icon: "plus" | "minus" | "search" }) {
  if (!items.length) return null;
  return (
    <div className={`reasons ${icon}`}>
      <h3><Icon name={icon} size={18} /> {title}</h3>
      <ul>{items.map((t) => <li key={t}>{t}</li>)}</ul>
    </div>
  );
}

function Take({ core, picks, chosen }: { core: Core; picks: Suggestion[]; chosen: string }) {
  const [said, setSaid] = useState("");
  const copy = () =>
    navigator.clipboard.writeText(asText(core, picks, chosen, location.href)).then(
      () => setSaid("Copied. You can paste it into a message or a note."),
      () => setSaid("This browser did not allow copying. Use Print instead."),
    );
  return (
    <div className="actions take">
      <button type="button" onClick={copy}><Icon name="copy" /> Copy my list</button>
      <button type="button" onClick={() => print()}><Icon name="printer" /> Print</button>
      <p role="status" className="hint">{said}</p>
    </div>
  );
}

export default function Find({ core }: { core: Core }) {
  const { params, set, weights } = useChoices(core);
  const { search } = useLocation();
  const results = useRef<HTMLHeadingElement>(null);
  const limit = (core.money && LIMITS.find((n) => String(n) === params.get("max"))) ?? null;
  const without = [...new Set((params.get("x") ?? "").split(","))].filter((c) => core.scores.some((r) => r.iso3 === c));
  const { picks, noPrice } = shortlist(core, weights, { limit, without });
  const names = (codes: string[]) => codes.map((c) => nameOf(core, c)).join(", ");
  const about = (path: string, iso3: string) => {
    const next = new URLSearchParams(search);
    next.set("c", iso3);
    return { pathname: path, search: `?${next}` };
  };
  const together = new URLSearchParams(search);
  together.set("c", picks.map((p) => p.iso3).join(","));
  together.delete("n");
  together.delete("mode");

  return (
    <>
      <FindTabs />
      <h1>Find my three</h1>
      <p className="lead">Thinking of living in Asia? Say what matters to you, and get three countries to look into, with reasons for and against.</p>
      <p className="notice">{WARNING}</p>
      <div className="grid find-grid">
        <Panel icon="sliders-horizontal" title="What matters to you?" className="wishes">
          <WeightSliders core={core} weights={weights} set={set} />
          {core.money && (
            <label className="field">
              <span>Price limit: what costs $100 in the US costs at most</span>
              <select value={limit ?? ""} onChange={(e) => set({ max: e.target.value || null })}>
                <option value="">No limit</option>
                {LIMITS.map((n) => <option key={n} value={n}>${n}</option>)}
              </select>
            </label>
          )}
          {noPrice.length > 0 && <p className="hint">Not in the list, because there are no recent prices: {names(noPrice)}</p>}
          {without.length > 0 && <p className="hint">You turned down: {names(without)} <button type="button" className="small" onClick={() => set({ x: null })}>Bring them back</button></p>}
        </Panel>
        <SmallGlobe core={core} year={core.manifest.latest_year} weights={weights} codes={picks.map((p) => p.iso3)} label={`Globe showing ${names(picks.map((p) => p.iso3))}`} />
      </div>

      <h2 className="mine" ref={results} tabIndex={-1}><Icon name="trophy" /> {picks.length === 3 ? "Your three" : picks.length ? `Only ${picks.length} left` : "No match"}</h2>
      <p role="status" className="unseen">{picks.length ? `Your list: ${names(picks.map((p) => p.iso3))}` : "No country fits."}</p>
      {picks.length > 0 && <p className="source">Your choices: {choices(weights, limit)}</p>}
      {!picks.length && <p className="hint">No country fits. Raise the price limit, bring countries back, or set a weight above zero.</p>}
      <div className="cards three">
        {picks.map((p) => (
          <article key={p.iso3} className="panel">
            <div className="suggestion">
              <Dial score={p.overall} size={104} />
              <div><h2>{nameOf(core, p.iso3)}</h2><p className="hint">Rank {p.rank} with your weights</p></div>
            </div>
            <CareLevel iso3={p.iso3} />
            <Reasons icon="plus" title="For" items={p.good} />
            <Reasons icon="minus" title="Against" items={p.bad} />
            <Reasons icon="search" title="Missing or uncertain" items={p.gaps} />
            <Source source={SCORE_SOURCE} year={core.manifest.latest_year} label={scoreLabel(core, p.iso3, core.manifest.latest_year)} />
            <div className="actions">
              <Link className="button" to={{ pathname: `/country/${p.iso3}`, search }}><Icon name="book-open" /> Country page</Link>
              <Link className="button" to={about("/travel", p.iso3)}><Icon name="map-pin" /> Cities and airports</Link>
              <button type="button" aria-label={`${nameOf(core, p.iso3)} is not for me`} onClick={() => { set({ x: [...without, p.iso3].join(",") }); results.current!.focus(); }}><Icon name="x" /> Not for me</button>
            </div>
          </article>
        ))}
      </div>
      {picks.length > 1 && <p className="actions"><Link className="button main" to={{ pathname: "/compare", search: `?${together}` }}><Icon name="scale" /> Compare these {picks.length}</Link></p>}
      {picks.length > 0 && <Take core={core} picks={picks} chosen={choices(weights, limit)} />}
    </>
  );
}
