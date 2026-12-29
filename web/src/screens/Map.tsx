import { geoMercator, geoPath } from "d3-geo";
import { useNavigate, useLocation } from "react-router";
import asia from "../assets/asia.json";
import { show } from "../lib/view";

// One blue, light to dark. The legend and the ranked list carry the numbers.
export const STEPS = ["#cde2fb", "#9ec5f4", "#5598e7", "#256abf", "#0d366b"];
const step = (value: number) => STEPS[Math.min(4, Math.floor(value / 20))];
const shapes = asia as unknown as GeoJSON.FeatureCollection<GeoJSON.Geometry, { iso3: string }>;
const path = geoPath(geoMercator().fitSize([800, 520], shapes));

export default function AsiaMap({ values, name }: { values: Map<string, number | null>; name: (c: string) => string }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  return (
    <figure>
      {/* Mouse shortcut only: keyboard and screen-reader users use the ranked list. */}
      <svg viewBox="0 0 800 520" role="img" aria-label="Map of Asia shaded by score. The ranked list gives the same numbers.">
        <pattern id="nodata" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#f0efec" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="#898781" strokeWidth="2" />
        </pattern>
        {shapes.features.map((f) => {
          const iso3 = f.properties.iso3;
          const value = values.get(iso3) ?? null;
          return (
            <path
              key={iso3}
              d={path(f) ?? ""}
              fill={value === null ? "url(#nodata)" : step(value)}
              stroke="#ffffff"
              strokeWidth={0.8}
              onClick={() => navigate({ pathname: `/country/${iso3}`, search })}
            >
              <title>{`${name(iso3)}: ${show(value)}`}</title>
            </path>
          );
        })}
      </svg>
      <figcaption>
        <ul className="legend">
          {STEPS.map((color, i) => (
            <li key={color}><span style={{ background: color }} />{i * 20}–{i * 20 + 20}</li>
          ))}
          <li><span className="hatch" />Not enough data</li>
        </ul>
        <p className="source">Map borders are for illustration and imply no position on disputed areas. Shapes: Natural Earth (public domain).</p>
      </figcaption>
    </figure>
  );
}
