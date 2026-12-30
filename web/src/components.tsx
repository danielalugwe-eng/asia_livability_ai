import type { ReactNode } from "react";
import Icon, { type IconName } from "./Icon";
import { colourOf, RAMP } from "./lib/colour";
import type { Core } from "./lib/data";
import { useCount } from "./lib/motion";
import type { Pillar } from "./lib/score";
import { nameOf, show, type Label } from "./lib/view";

export const PILLAR_ICONS: Record<Pillar, IconName> = {
  health: "heart-pulse", economy: "coins", education: "graduation-cap", environment: "leaf", safety_infra: "shield-check",
};
export const PillarIcon = ({ pillar }: { pillar: Pillar }) => <span className={`badge ${pillar}`}><Icon name={PILLAR_ICONS[pillar]} size={18} /></span>;

/** Decoration only: the name always stands beside it. */
export const Flag = ({ iso3 }: { iso3: string }) => <img className="flag" src={`./flags/${iso3}.svg`} alt="" draggable={false} />;

/** Every figure states its source, year and one label. */
export function Source({ source, year, label }: { source: string; year: number | string; label: Label }) {
  return (
    <p className="source">
      Source: {source} · {year} · <strong>{label}</strong>
    </p>
  );
}

export function CountrySelect({ core, value, label, onChange, without = [], disabled }: {
  core: Core; value: string; label: string; onChange: (iso3: string) => void; without?: string[]; disabled?: boolean;
}) {
  const codes = [...new Set(core.scores.map((r) => r.iso3))].filter((c) => c === value || !without.includes(c)).sort((a, b) =>
    nameOf(core, a).localeCompare(nameOf(core, b)),
  );
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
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
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {years.map((y) => (
          <option key={y} value={y}>{y}</option>
        ))}
      </select>
    </label>
  );
}

/** A bar whose length and colour both show the score. The number beside it is the exact value. */
export function Bar({ score }: { score: number | null }) {
  return <span className="track"><span style={{ width: `${score ?? 0}%`, background: colourOf(score) }} /></span>;
}

/** A score inside a ring that fills up. */
export function Dial({ score, size = 168 }: { score: number | null; size?: number }) {
  const shown = useCount(score ?? 0);
  const round = 2 * Math.PI * 52;
  return (
    <div className="dial" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="52" className="groove" />
        <circle cx="60" cy="60" r="52" stroke={colourOf(score)} strokeDasharray={`${(shown / 100) * round} ${round}`} transform="rotate(-90 60 60)" />
      </svg>
      {score === null ? <p className="none-yet">Not enough data</p> : (
        <p><span aria-hidden="true">{shown.toFixed(1)}</span><span className="unseen">{show(score)}</span><small>out of 100</small></p>
      )}
    </div>
  );
}

export function Legend({ of }: { of: string }) {
  return (
    <ul className="legend" aria-label={`Colours: ${of}`}>
      {RAMP.map(({ hex, text }) => <li key={hex}><span style={{ background: hex }} />{text}</li>)}
      <li><span className="hatch" />Not enough data</li>
    </ul>
  );
}

export function Panel({ icon, title, children, className = "" }: { icon: IconName; title: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`panel ${className}`}>
      <h2><Icon name={icon} /> {title}</h2>
      {children}
    </section>
  );
}
