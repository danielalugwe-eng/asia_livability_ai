// Decides whether this device can draw the globe, and loads the 3D tools only then.
import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import type { Core } from "./lib/data";
import { rankRows, type Weights } from "./lib/score";
import { letters, mapName } from "./lib/names";
import { areas } from "./lib/shapes";
import { nameOf } from "./lib/view";
import type { GlobeProps } from "./screens/Globe";

const Globe = lazy(() => import("./screens/Globe"));
const WAITING = <div className="stage waiting"><p>Loading the globe…</p></div>;

class Guard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

let able: boolean | undefined;
export function canDraw3D(): boolean {
  if (able === undefined) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      able = gl !== null;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      able = false;
    }
  }
  return able;
}

export function Stage({ label, ...globe }: GlobeProps & { label: string }) {
  return (
    <Guard onFail={globe.onLost}>
      <Suspense fallback={WAITING}>
        <div role="img" aria-label={label}><Globe {...globe} /></div>
      </Suspense>
    </Guard>
  );
}

/** A small globe that flies to the chosen countries. It adds nothing that the page does not also say in words.
 *  Starting it keeps a slow computer busy for a second or more, so it waits until the words are on the screen. */
export function SmallGlobe({ core, year, weights, codes, label, ready = true }: { core: Core; year: number; weights: Weights; codes: string[]; label: string; ready?: boolean }) {
  const [works, setWorks] = useState(canDraw3D);
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (!ready || started) return;
    const wait = setTimeout(() => setStarted(true), 50);
    return () => clearTimeout(wait);
  }, [ready, started]);
  if (!works) return null;
  const marks = new Map(rankRows(core.scores.filter((r) => r.year === year), weights).map((r) => [r.iso3, { height: r.overall, colour: r.overall }]));
  const names = [...new Set(codes)].map((iso3) => ({ iso3, text: mapName(iso3, nameOf(core, iso3)), size: letters(areas.get(iso3)!), lit: true }));
  return (
    <div className="small-globe">
      {started ? <Stage marks={marks} focus={codes} names={names} onLost={() => setWorks(false)} label={label} /> : WAITING}
    </div>
  );
}
