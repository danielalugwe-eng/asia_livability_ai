import { useId } from "react";
import { CountrySelect } from "../components";
import { loadChanges, useLoaded, type Core } from "../lib/data";
import { nameOf, useChoices } from "../lib/view";
import { Problem } from "../App";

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
      <CountrySelect core={core} value={iso3} label="Country" onChange={(v) => set({ c: v || null })} />{" "}
      <label htmlFor={id}>Section</label>{" "}
      <select id={id} value={section} onChange={(e) => set({ s: e.target.value || null })}>
        <option value="">All sections</option>
        {[...new Set((data ?? []).map((r) => r.section))].map((s) => <option key={s}>{s}</option>)}
      </select>
      {error ? <Problem message={error} /> : data === undefined ? <p>Loading…</p> : !rows.length ? <p>No changes recorded.</p> : (
        <ul>
          {rows.map((r, i) => (
            <li key={i}>
              <strong>{r.date}</strong> · {nameOf(core, r.iso3)}: {r.section}. {String(r.before)} → {String(r.after)}. {r.reason}{" "}
              <a href={r.source_url}>Source</a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
