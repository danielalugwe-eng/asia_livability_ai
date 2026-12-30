// Country names in bold letters over the map. The page says the same in the list and the ranking, so readers skip them.
import type { CSSProperties, Ref } from "react";
import { Flag } from "./components";
import { aside, spread, type Box } from "./lib/names";

/** In order of importance: when two names would touch, the earlier one stays. */
export interface MapName { iso3: string; text: string; size: number; lit: boolean; rank?: number }

export function Names({ list, ref }: { list: MapName[]; ref: Ref<HTMLDivElement> }) {
  return (
    <div className="names" ref={ref} aria-hidden="true">
      {/* A fixed order in the page: moving a name would play its entrance again. */}
      {[...list].sort((a, b) => a.iso3.localeCompare(b.iso3)).map(({ iso3, text, size, lit, rank }) => (
        <span key={iso3} data-iso={iso3} className={lit ? "lit" : undefined} style={{ "--size": `${size}px` } as CSSProperties}>
          {rank && <i>{rank}</i>}
          <Flag iso3={iso3} />
          {[...text].map((letter, i) => <b key={i} style={{ "--i": i } as CSSProperties}>{letter}</b>)}
        </span>
      ))}
    </div>
  );
}

/** Puts every name at its place in pixels, and shows the ones that fit. */
export function arrange(layer: HTMLElement, list: MapName[], at: (iso3: string) => [number, number] | null) {
  const frame = layer.getBoundingClientRect();
  const taken = [...(layer.closest(".explore")?.querySelectorAll(".intro, .card, .views, .knobs, .big-year") ?? [])]
    .map((e) => e.getBoundingClientRect())
    .filter((r) => r.width > 0)
    .map((r) => ({ left: r.left - frame.left, right: r.right - frame.left, top: r.top - frame.top, bottom: r.bottom - frame.top }));
  const items = new Map([...layer.children].map((e) => [(e as HTMLElement).dataset.iso!, e as HTMLElement]));
  const room = { w: frame.width, h: frame.height };
  const chosen: Box[] = []; // chosen names step aside for each other too
  const labels = list.flatMap(({ iso3, lit }) => {
    const [item, spot] = [items.get(iso3), at(iso3)];
    if (!item || !spot) return [];
    const label = { id: iso3, x: spot[0], y: spot[1], w: item.offsetWidth, h: item.offsetHeight };
    if (!lit) return [label];
    const free = aside(label, [...taken, ...chosen], room);
    chosen.push({ left: free.x - free.w / 2, right: free.x + free.w / 2, top: free.y - free.h / 2, bottom: free.y + free.h / 2 });
    return [free];
  });
  const fit = spread(labels, taken, room);
  // Whole pixels keep the letters sharp.
  for (const { id, x, y, w, h } of labels) items.get(id)!.style.transform = `translate(${Math.round(x - w / 2)}px, ${Math.round(y - h / 2)}px)`;
  for (const [id, item] of items) item.toggleAttribute("data-on", fit.has(id));
}
