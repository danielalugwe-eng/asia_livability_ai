// One country up close, with its cities and airports. The list beside it says the same in words.
import { geoMercator } from "d3-geo";
import { useMemo } from "react";
import shapes from "./assets/globe.json";
import type { Point, Polygon } from "./lib/area";
import { spread } from "./lib/names";
import type { Spot } from "./lib/places";

// A smaller drawing on a phone keeps the names readable.
const [W, H] = matchMedia("(max-width: 899px)").matches ? [360, 300] : [640, 480];
const asia = shapes.asia as unknown as Record<string, Polygon[]>;
const rest = shapes.rest as unknown as Polygon[];
const LABELS = 14;
const CLOSEST = 60_000;

export default function CountryMap({ iso3, name, spots, picked, onPick }: {
  iso3: string; name: string; spots: Spot[]; picked: string | null; onPick: (id: string) => void;
}) {
  const { land, place } = useMemo(() => {
    const own = asia[iso3] ?? [];
    const points = [...own.flat(2), ...spots.map((s): Point => [s.lon, s.lat])];
    const projection = geoMercator().fitExtent([[30, 30], [W - 30, H - 30]], { type: "MultiPoint", coordinates: points });
    if (projection.scale() > CLOSEST) { // a single town would zoom in without end
      const middle = projection.invert!([W / 2, H / 2])!;
      projection.scale(CLOSEST).center(middle).translate([W / 2, H / 2]);
    }
    const place = (lon: number, lat: number) => projection([lon, Math.max(-80, Math.min(80, lat))])!;
    const draw = (polygons: Polygon[]) => polygons.flat().map((ring) => {
      const line = ring.map(([lon, lat]) => place(lon, lat));
      const [xs, ys] = [line.map((p) => p[0]), line.map((p) => p[1])];
      const seen = Math.max(...xs) > 0 && Math.min(...xs) < W && Math.max(...ys) > 0 && Math.min(...ys) < H;
      return seen ? `M${line.map((p) => p.map((n) => n.toFixed(1)).join(",")).join("L")}Z` : "";
    }).join("");
    return { place, land: { own: draw(own), others: draw([...Object.entries(asia).filter(([c]) => c !== iso3).flatMap(([, p]) => p), ...rest]) } };
  }, [iso3, spots]);

  const dots = spots.map((s) => ({ ...s, at: place(s.lon, s.lat), r: s.kind === "airport" ? 4 : 3 + Math.min(6, Math.sqrt(s.people / 1e6) * 1.8) }));
  const chosen = dots.find((d) => d.id === picked);
  const wanted = [...(chosen ? [chosen] : []), ...dots.filter((d) => d.kind === "city" && d !== chosen).slice(0, LABELS)];
  const label = (d: (typeof dots)[number]) => {
    const w = d.name.length * 7.6 + 6;
    const x = d.at[0] + d.r + 4 + w / 2;
    return { id: d.id, x: x + w / 2 > W ? d.at[0] - d.r - 4 - w / 2 : x, y: d.at[1], w, h: 16 };
  };
  const labels = new Map(wanted.map((d) => [d.id, label(d)]));
  const fit = spread([...labels.values()], [], { w: W, h: H });
  return (
    <svg className="country-map" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Map of ${name} with its cities and airports. The list gives the same places.`}>
      <path className="others" d={land.others} />
      <path className="own" d={land.own} />
      {/* Mouse shortcut only: the list has a button for every place. */}
      {[...dots].reverse().map((d) => (
        <g key={d.id} className={`${d.kind}${d === chosen ? " chosen" : ""}`} transform={`translate(${d.at[0].toFixed(1)} ${d.at[1].toFixed(1)})`} onClick={() => onPick(d.id)}>
          {d.kind === "airport" ? <rect x={-3.6} y={-3.6} width={7.2} height={7.2} transform="rotate(45)" /> : <circle r={d.r} />}
          <title>{d.name}</title>
        </g>
      ))}
      {chosen && <circle className="ring" cx={chosen.at[0]} cy={chosen.at[1]} r={chosen.r + 6} />}
      {wanted.filter((d) => fit.has(d.id)).map((d) => (
        <text key={d.id} className={d === chosen ? "chosen" : undefined} x={labels.get(d.id)!.x} y={d.at[1] + 4.5} textAnchor="middle">{d.name}</text>
      ))}
    </svg>
  );
}
