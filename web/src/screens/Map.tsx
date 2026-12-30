import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Link, useLocation } from "react-router";
import { Bar, CountrySelect, Flag, PillarIcon } from "../components";
import Icon, { type IconName } from "../Icon";
import { colourOf } from "../lib/colour";
import { loadCountry, useLoaded, type Core } from "../lib/data";
import { PILLARS, PILLAR_LABELS, type Pillar, type Pillars } from "../lib/score";
import { letters, mapName } from "../lib/names";
import { areas, elsewhere, outlines, spots } from "../lib/shapes";
import { show } from "../lib/view";
import { MoneyLines } from "../MoneyPanel";
import { arrange, Names, type MapName } from "../Names";
import { Story } from "../Story";
import { CareLines } from "../Care";
import { PlaceNote, PlaceSearch } from "../PlaceSearch";
import type { Place } from "../lib/places";
import { TipLines } from "../Culture";
import { LifeLines } from "../Life";
import { FoodLines } from "../Food";
import { canDraw3D, Stage } from "../Stage";
import type { Move } from "./Globe";

export interface MapRow { iso3: string; name: string; overall: number | null; rank: number | null; pillars: Pillars }

const WIDE = "(min-width: 900px)";
const CARD = 390; // the text and card on the left of a wide screen

function Flat({ rows, names, colour, active, onPick, onHover }: {
  rows: MapRow[]; names: MapName[]; colour: (row: MapRow) => number | null; active: string | null;
  onPick: (iso3: string) => void; onHover: (iso3: string | null) => void;
}) {
  const byCode = new Map(rows.map((r) => [r.iso3, r]));
  const map = useRef<SVGSVGElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const write = () => {
      const [view, frame] = [map.current!.getScreenCTM(), layer.current!.getBoundingClientRect()];
      if (!view) return;
      arrange(layer.current!, names, (iso3) => {
        const { x, y } = new DOMPoint(...spots.get(iso3)!).matrixTransform(view);
        return [x - frame.left, y - frame.top];
      });
    };
    write();
    const watch = new ResizeObserver(write);
    watch.observe(map.current!);
    return () => watch.disconnect();
  });
  return (
    // Mouse shortcut only: keyboard and screen-reader users have the country list and the ranking.
    <div className="flat-box">
    <svg ref={map} className="flat" viewBox={matchMedia(WIDE).matches ? "-420 -50 1240 640" : "0 0 800 520"} role="img" aria-label="Map of Asia shaded by score. The ranked list gives the same numbers.">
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
    <Names list={names} ref={layer} />
    </div>
  );
}

const MOVES: [Move, string, IconName][] = [
  ["in", "Zoom in", "plus"], ["out", "Zoom out", "minus"], ["left", "Turn left", "rotate-ccw"],
  ["right", "Turn right", "rotate-cw"], ["reset", "Reset view", "locate-fixed"],
];

export default function AsiaMap({ core, rows, by, year, flat, onFlat, picked, onPick, at, onPlace, hovered, onHover, compared, onCompare }: {
  core: Core; rows: MapRow[]; by: Pillar | null; year: number; flat: boolean; onFlat: (on: boolean) => void;
  picked: string | null; onPick: (iso3: string | null) => void; at: string | null; onPlace: (place: Place) => void; hovered: string | null; onHover: (iso3: string | null) => void;
  compared: string[]; onCompare: (codes: string[]) => void;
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
  const story = useLoaded(async () => (picked ? loadCountry(picked) : null), picked ?? "");
  const added = chosen ? compared.includes(chosen.iso3) : false;
  const follow = (event: PointerEvent) => {
    const { left, top } = box.current!.getBoundingClientRect();
    box.current!.style.setProperty("--x", `${event.clientX - left}px`);
    box.current!.style.setProperty("--y", `${event.clientY - top}px`);
  };
  // The chosen country is written first, then the one under the pointer, then the rest by size.
  const first = (r: MapRow) => (r === chosen ? 0 : r === near ? 1 : 2);
  const names: MapName[] = [...rows].sort((a, b) => first(a) - first(b) || areas.get(b.iso3)! - areas.get(a.iso3)!).map((r) => ({
    iso3: r.iso3, text: mapName(r.iso3, r.name), size: letters(areas.get(r.iso3)!), lit: r === chosen || r === near,
    rank: r.rank !== null && r.rank <= 3 ? r.rank : undefined,
  }));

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
      ) : <Flat rows={rows} names={names} colour={colour} active={hovered ?? picked} onPick={onPick} onHover={onHover} />}

      {year !== core.manifest.latest_year && <p className="big-year" aria-hidden="true">{year}</p>}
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
        <div className="find">
          <CountrySelect core={core} value={picked ?? ""} label="Find a country" onChange={(v) => onPick(v || null)} />
          {chosen && <button type="button" className="round" aria-label="Close" title="Close" onClick={() => { onPick(null); box.current!.querySelector("select")!.focus(); }}><Icon name="x" /></button>}
        </div>
        {!chosen && <PlaceSearch core={core} label="Or type any place" onPick={(p) => { onPlace(p); box.current!.querySelector("select")!.focus(); }} />}
        <div role="status">
          {chosen ? (
            <>
              <h2 className="card-title"><i style={{ background: colourOf(chosen.overall) }} /><Flag iso3={chosen.iso3} />{chosen.name}</h2>
              <p>{chosen.overall === null ? "Not enough data" : <><b>{show(chosen.overall)}</b> out of 100, rank {chosen.rank}</>}</p>
              <PlaceNote core={core} iso3={chosen.iso3} at={at} />
            </>
          ) : <><p className="hint">Tap any raised country, or choose one here.</p><Link className="button main" to={{ pathname: "/find", search }}><Icon name="search" /> Find my three</Link><Link className="button" to={{ pathname: "/find/check", search }}><Icon name="list-checks" /> Check my list of cities</Link></>}
        </div>
        {chosen && (
          <div className="story" tabIndex={0} role="region" aria-label={`About ${chosen.name}`} key={chosen.iso3}>
            {story.data ? <Story country={story.data} money={<MoneyLines core={core} iso3={chosen.iso3} />} tips={<><CareLines iso3={chosen.iso3} /><LifeLines iso3={chosen.iso3} /><FoodLines iso3={chosen.iso3} /><TipLines iso3={chosen.iso3} /></>} /> : <p className="hint">{story.error ?? (story.data === null ? "No story yet." : "Loading…")}</p>}
            <h3><Icon name="layers" size={18} /> Five topics</h3>
            <ul className="mini">
              {PILLARS.map((p) => (
                <li key={p}><PillarIcon pillar={p} /><span>{PILLAR_LABELS[p]}</span><Bar score={chosen.pillars[p]} /><span>{chosen.pillars[p] === null ? "–" : Math.round(chosen.pillars[p])}</span></li>
              ))}
            </ul>
          </div>
        )}
        {chosen && (
          <div className="actions">
            <Link className="button main" to={{ pathname: `/country/${chosen.iso3}`, search }}>Open country page</Link>
            <button type="button" aria-pressed={added} disabled={!added && compared.length >= 4} onClick={() => onCompare(added ? compared.filter((c) => c !== chosen.iso3) : [...compared, chosen.iso3])}>
              <Icon name={added ? "minus" : "plus"} /> {added ? "In compare" : compared.length >= 4 ? "Compare is full" : "Add to compare"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
