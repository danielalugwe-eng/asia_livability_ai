// The five sliders. The choice is kept in the web address, so it follows the reader to every screen.
import { PillarIcon } from "./components";
import Icon from "./Icon";
import { DEFAULT_WEIGHTS, PILLARS, PILLAR_LABELS, type Weights } from "./lib/score";

export function WeightSliders({ weights, set }: { weights: Weights; set: (changes: Record<string, string | null>) => void }) {
  const percent = PILLARS.map((p) => Math.round(weights[p] * 100));
  const change = (index: number, value: number) => set({ w: percent.map((v, i) => (i === index ? value : v)).join(",") });
  return (
    <>
      {PILLARS.map((p, i) => (
        <label key={p} className="slider">
          <PillarIcon pillar={p} />
          <span>{PILLAR_LABELS[p]}</span>
          <input type="range" min={0} max={100} step={5} value={percent[i]} onChange={(e) => change(i, Number(e.target.value))} />
          <output>{percent[i]}</output>
        </label>
      ))}
      <button type="button" onClick={() => set({ w: null })} disabled={PILLARS.every((p) => weights[p] === DEFAULT_WEIGHTS[p])}>
        <Icon name="rotate-ccw" /> Reset weights
      </button>
    </>
  );
}
