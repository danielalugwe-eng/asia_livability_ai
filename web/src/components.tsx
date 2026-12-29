import type { Core } from "./lib/data";
import { nameOf, type Label } from "./lib/view";

/** Every figure states its source, year and one label. */
export function Source({ source, year, label }: { source: string; year: number | string; label: Label }) {
  return (
    <p className="source">
      Source: {source} · {year} · <strong>{label}</strong>
    </p>
  );
}

export function CountrySelect({ core, value, label, onChange }: {
  core: Core; value: string; label: string; onChange: (iso3: string) => void;
}) {
  const codes = [...new Set(core.scores.map((r) => r.iso3))].sort((a, b) =>
    nameOf(core, a).localeCompare(nameOf(core, b)),
  );
  return (
    <label>
      {label}{" "}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose a country</option>
        {codes.map((c) => (
          <option key={c} value={c}>{nameOf(core, c)}</option>
        ))}
      </select>
    </label>
  );
}

export function YearSelect({ years, value, label, onChange }: {
  years: number[]; value: number; label: string; onChange: (year: number) => void;
}) {
  return (
    <label>
      {label}{" "}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {years.map((y) => (
          <option key={y} value={y}>{y}</option>
        ))}
      </select>
    </label>
  );
}
