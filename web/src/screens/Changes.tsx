import { useId } from "react";
import { CountrySelect } from "../components";
import Icon from "../Icon";
import { loadChanges, useLoaded, type Core } from "../lib/data";
import { nameOf, useChoices } from "../lib/view";
import { Problem } from "../App";

const plain = (value: unknown) => (typeof value === "number" ? value.toLocaleString("en", { maximumFractionDigits: 2 }) : String(value));

export default function Changes({ core }: { core: Core }) {
  const { set, chosen, params } = useChoices(core);
  const id = useId();
  const { data, error } = useLoaded(loadChanges, "changes");
  const iso3 = chosen[0] ?? "";
  const section = params.get("s") ?? "";
  const rows = (data ?? []).filter((r) => (!iso3 || r.iso3 === iso3) && (!section || r.section === section));
  return (
    <>
      <h1>What changed</h1>
      <p className="lead">Corrections to the country facts, each with its date and source.</p>
      <div className="choose">
      <CountrySelect core={core} value={iso3} label="Country" onChange={(v) => set({ c: v || null })} />
      <div className="field"><label htmlFor={id}>Section</label>
      <select id={id} value={section} onChange={(e) => set({ s: e.target.value || null })}>
        <option value="">All sections</option>
        {[...new Set((data ?? []).map((r) => r.section))].map((s) => <option key={s}>{s}</option>)}
      </select></div>
      </div>
      {error ? <Problem message={error} /> : data === undefined ? <p>Loading…</p> : !rows.length ? <p>No changes recorded.</p> : (
        <ol className="timeline">
          {rows.map((r, i) => (
            <li key={i}>
              <time dateTime={r.date}>{r.date}</time>
              <p><strong>{nameOf(core, r.iso3)}</strong>: {r.section.replace("area_km2", "area (km²)").replaceAll("_", " ")}</p>
              <p><s>{plain(r.before)}</s> <Icon name="arrow-right" size={16} /><span className="unseen"> became </span> <b>{plain(r.after)}</b></p>
              <p className="source">{r.reason} <a href={r.source_url}>Source</a></p>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
