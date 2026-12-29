// Decides whether this device can draw the globe, and loads the 3D tools only then.
import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import type { Core } from "./lib/data";
import { rankRows, type Weights } from "./lib/score";
import type { GlobeProps } from "./screens/Globe";

const Globe = lazy(() => import("./screens/Globe"));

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
      <Suspense fallback={<div className="stage waiting"><p>Loading the globe…</p></div>}>
        <div role="img" aria-label={label}><Globe {...globe} /></div>
      </Suspense>
    </Guard>
  );
}

/** A small globe that flies to the chosen countries. It adds nothing that the page does not also say in words. */
export function SmallGlobe({ core, year, weights, codes, label }: { core: Core; year: number; weights: Weights; codes: string[]; label: string }) {
  const [works, setWorks] = useState(canDraw3D);
  if (!works) return null;
  const marks = new Map(rankRows(core.scores.filter((r) => r.year === year), weights).map((r) => [r.iso3, { height: r.overall, colour: r.overall }]));
  return (
    <div className="small-globe">
      <Stage marks={marks} focus={codes} onLost={() => setWorks(false)} label={label} />
    </div>
  );
}
