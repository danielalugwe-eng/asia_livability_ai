import { Component, lazy, Suspense, useCallback, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { path, shapes, step, STEPS } from "../lib/shapes";
import { show } from "../lib/view";
import type { Move } from "./Map3D";

// The 3D tools are large, so they load only when a reader opens the 3D map.
const Map3D = lazy(() => import("./Map3D"));

export interface MapRow { iso3: string; name: string; overall: number | null; rank: number | null }

function Flat({ rows }: { rows: Map<string, MapRow> }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  return (
    // Mouse shortcut only: keyboard and screen-reader users use the ranked list.
    <svg viewBox="0 0 800 520" role="img" aria-label="Map of Asia shaded by score. The ranked list gives the same numbers.">
      <pattern id="nodata" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="6" height="6" fill="#f0efec" />
        <line x1="0" y1="0" x2="0" y2="6" stroke="#898781" strokeWidth="2" />
      </pattern>
      {shapes.features.map((f) => {
        const { iso3 } = f.properties;
        const row = rows.get(iso3);
        const value = row?.overall ?? null;
        return (
          <path
            key={iso3}
            d={path(f) ?? ""}
            fill={value === null ? "url(#nodata)" : step(value)}
            stroke="#ffffff"
            strokeWidth={0.8}
            onClick={() => navigate({ pathname: `/country/${iso3}`, search })}
          >
            <title>{`${row?.name ?? iso3}: ${show(value)}`}</title>
          </path>
        );
      })}
    </svg>
  );
}

class Guard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function canDraw3D() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

const MOVES: [Move, string][] = [["in", "Zoom in"], ["out", "Zoom out"], ["left", "Turn left"], ["right", "Turn right"], ["reset", "Reset view"]];

function Solid({ rows, onFail }: { rows: Map<string, MapRow>; onFail: () => void }) {
  const { search } = useLocation();
  const [picked, setPicked] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const move = useRef<(m: Move) => void>(() => {});
  const onReady = useCallback((run: (m: Move) => void) => { move.current = run; setReady(true); }, []);
  const active = hovered ?? picked;
  const row = active ? rows.get(active) : undefined;
  const sorted = [...rows.values()].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <p>Taller block, higher score. Drag to turn. Tap a country to see its score.</p>
      <div className="tools">
        {MOVES.map(([m, text]) => <button key={m} type="button" disabled={!ready} onClick={() => move.current(m)}>{text}</button>)}
        <label>Find a country{" "}
          <select value={picked ?? ""} onChange={(e) => { setHovered(null); setPicked(e.target.value || null); }}>
            <option value="">Choose a country</option>
            {sorted.map((r) => <option key={r.iso3} value={r.iso3}>{r.name}</option>)}
          </select>
        </label>
      </div>
      <div className="card" role="status">
        {row ? (
          <>
            <strong>{row.name}</strong>{" "}
            {row.overall === null ? "Not enough data" : `${show(row.overall)} out of 100, rank ${row.rank}`}{" · "}
            <Link to={{ pathname: `/country/${row.iso3}`, search }}>Open country page</Link>
          </>
        ) : "No country chosen yet."}
      </div>
      <Guard onFail={onFail}>
        <Suspense fallback={<p className="stage">Loading the 3D map…</p>}>
          <div role="img" aria-label="3D map of Asia. Taller blocks mean higher scores. The ranked list gives the same numbers.">
            <Map3D values={new Map([...rows].map(([k, r]) => [k, r.overall]))} active={active} onPick={setPicked} onHover={setHovered} onReady={onReady} onLost={onFail} />
          </div>
        </Suspense>
      </Guard>
    </>
  );
}

export default function AsiaMap({ rows, solid, onSolid }: { rows: MapRow[]; solid: boolean; onSolid: (on: boolean) => void }) {
  const [works, setWorks] = useState(true);
  const byCode = new Map(rows.map((r) => [r.iso3, r]));
  const open = (on: boolean) => {
    if (on) setWorks(canDraw3D());
    onSolid(on);
  };
  const [checked] = useState(() => !solid || canDraw3D()); // for a shared link that opens in 3D
  const draw3D = solid && works && checked;
  return (
    <figure>
      <div className="tools" role="group" aria-label="Map view">
        <button type="button" aria-pressed={!draw3D} onClick={() => open(false)}>Flat map</button>
        <button type="button" aria-pressed={draw3D} onClick={() => open(true)}>3D map</button>
      </div>
      {solid && !draw3D && <p className="notice" role="status">This device cannot show the 3D map, so here is the flat one.</p>}
      {draw3D ? <Solid rows={byCode} onFail={() => setWorks(false)} /> : <Flat rows={byCode} />}
      <figcaption>
        <ul className="legend">
          {STEPS.map((color, i) => (
            <li key={color}><span style={{ background: color }} />{i * 20}–{i * 20 + 20}</li>
          ))}
          <li><span className={draw3D ? "none" : "hatch"} />Not enough data</li>
          {draw3D && <li><span className="chosen" />Chosen country</li>}
        </ul>
        <p className="source">Map borders are for illustration and imply no position on disputed areas. Shapes: Natural Earth (public domain).</p>
      </figcaption>
    </figure>
  );
}
