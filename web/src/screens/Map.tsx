import { useCallback, useRef, useState, type PointerEvent } from "react";
import { Link, useLocation } from "react-router";
import { Bar, CountrySelect, PillarIcon } from "../components";
import Icon, { type IconName } from "../Icon";
import { colourOf } from "../lib/colour";
import type { Core } from "../lib/data";
import { PILLARS, PILLAR_LABELS, type Pillar, type Pillars } from "../lib/score";
import { elsewhere, outlines } from "../lib/shapes";
import { show } from "../lib/view";
import { canDraw3D, Stage } from "../Stage";
import type { Move } from "./Globe";

export interface MapRow { iso3: string; name: string; overall: number | null; rank: number | null; pillars: Pillars }

const WIDE = "(min-width: 900px)";
const CARD = 330; // the text and card on the left of a wide screen

function Flat({ rows, colour, active, onPick, onHover }: {
  rows: MapRow[]; colour: (row: MapRow) => number | null; active: string | null;
  onPick: (iso3: string) => void; onHover: (iso3: string | null) => void;
}) {
  const byCode = new Map(rows.map((r) => [r.iso3, r]));
  return (
    // Mouse shortcut only: keyboard and screen-reader users have the country list and the ranking.
    <svg className="flat" viewBox={matchMedia(WIDE).matches ? "-420 -50 1240 640" : "0 0 800 520"} role="img" aria-label="Map of Asia shaded by score. The ranked list gives the same numbers.">
      <pattern id="nodata" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="6" height="6" fill="#33464e" />
        <line x1="0" y1="0" x2="0" y2="6" stroke="#8C999B" strokeWidth="2" />
      </pattern>
      <path className="elsewhere" d={elsewhere} />
      {outlines.map(({ iso3, d }) => {
        const row = byCode.get(iso3);
        const value = row ? colour(row) : null;
        return (
          <path
            key={iso3}
            className={active === iso3 ? "country lit" : "country"}
            d={d}
            fill={value === null ? "url(#nodata)" : colourOf(value)}
            onClick={() => onPick(iso3)}
            onPointerMove={() => onHover(iso3)}
            onPointerLeave={() => onHover(null)}
          />
        );
      })}
    </svg>
  );
}

const MOVES: [Move, string, IconName][] = [
  ["in", "Zoom in", "plus"], ["out", "Zoom out", "minus"], ["left", "Turn left", "rotate-ccw"],
  ["right", "Turn right", "rotate-cw"], ["reset", "Reset view", "locate-fixed"],
];

export default function AsiaMap({ core, rows, by, year, flat, onFlat, picked, onPick, hovered, onHover }: {
  core: Core; rows: MapRow[]; by: Pillar | null; year: number; flat: boolean; onFlat: (on: boolean) => void;
  picked: string | null; onPick: (iso3: string | null) => void; hovered: string | null; onHover: (iso3: string | null) => void;
}) {
  const { search } = useLocation();
  const [works, setWorks] = useState(canDraw3D);
  const [ready, setReady] = useState(false);
  const move = useRef<(m: Move) => void>(() => {});
  const onReady = useCallback((run: (m: Move) => void) => { move.current = run; setReady(true); }, []);
  const onLost = useCallback(() => setWorks(false), []);
  const box = useRef<HTMLDivElement>(null);
  const globe = !flat && works;
  const colour = (row: MapRow) => (by ? row.pillars[by] : row.overall);
  const find = (iso3: string | null) => rows.find((r) => r.iso3 === iso3);
  const [near, chosen] = [find(hovered), find(picked)];
  const follow = (event: PointerEvent) => {
    const { left, top } = box.current!.getBoundingClientRect();
    box.current!.style.setProperty("--x", `${event.clientX - left}px`);
    box.current!.style.setProperty("--y", `${event.clientY - top}px`);
  };
  const names = [...rows.filter((r) => r.rank !== null && r.rank <= 3), ...(chosen && !(chosen.rank !== null && chosen.rank <= 3) ? [chosen] : [])]
    .map((r) => ({ iso3: r.iso3, text: r.rank === null ? r.name : `${r.rank} ${r.name}` }));

  return (
    <div className="map" ref={box} onPointerMove={follow} onPointerLeave={() => onHover(null)}>
      {!flat && !works && <p className="notice" role="status">This device cannot show the 3D map, so here is the flat one.</p>}
      {globe ? (
        <Stage
          label="Globe with Asia raised. Taller and lighter countries have higher scores. The ranked list gives the same numbers."
          marks={new Map(rows.map((r) => [r.iso3, { height: r.overall, colour: colour(r) }]))}
          focus={picked ? [picked] : []}
          hovered={hovered}
          names={names}
          onPick={onPick}
          onHover={onHover}
          onReady={onReady}
          onLost={onLost}
          shift={matchMedia(WIDE).matches ? CARD / 2 : 0}
        />
      ) : <Flat rows={rows} colour={colour} active={hovered ?? picked} onPick={onPick} onHover={onHover} />}

      <p className="big-year" aria-hidden="true">{year}</p>
      <div className="views" role="group" aria-label="Map view">
        <button type="button" aria-pressed={globe} disabled={!works} onClick={() => onFlat(false)}><Icon name="globe" /> 3D globe</button>
        <button type="button" aria-pressed={!globe} onClick={() => onFlat(true)}><Icon name="map" /> Flat map</button>
      </div>
      {globe && (
        <div className="knobs" role="group" aria-label="Move the globe">
          {MOVES.map(([m, text, icon]) => (
            <button key={m} type="button" className="round" aria-label={text} title={text} disabled={!ready} onClick={() => move.current(m)}><Icon name={icon} /></button>
          ))}
        </div>
      )}
      {near && near !== chosen && (
        <p className="tag" aria-hidden="true">
          <strong>{near.name}</strong> {show(near.overall)}{by && <> · {PILLAR_LABELS[by]} {show(near.pillars[by])}</>}
        </p>
      )}

      <div className="card">
        <CountrySelect core={core} value={picked ?? ""} label="Find a country" onChange={(v) => onPick(v || null)} />
        <div role="status">
          {chosen ? (
            <>
              <p className="card-title"><i style={{ background: colourOf(chosen.overall) }} /><strong>{chosen.name}</strong></p>
              <p>{chosen.overall === null ? "Not enough data" : <><b>{show(chosen.overall)}</b> out of 100, rank {chosen.rank}</>}</p>
              <ul className="mini">
                {PILLARS.map((p) => (
                  <li key={p}><PillarIcon pillar={p} /><span className="unseen">{PILLAR_LABELS[p]}</span><Bar score={chosen.pillars[p]} /><span>{chosen.pillars[p] === null ? "–" : Math.round(chosen.pillars[p])}</span></li>
                ))}
              </ul>
            </>
          ) : <p className="hint">Tap any raised country, or choose one here.</p>}
        </div>
        {chosen && (
          <div className="actions">
            <Link className="button main" to={{ pathname: `/country/${chosen.iso3}`, search }}>Open country page <Icon name="arrow-right" /></Link>
            <button type="button" className="round" aria-label="Close" title="Close" onClick={() => onPick(null)}><Icon name="x" /></button>
          </div>
        )}
      </div>
    </div>
  );
}
