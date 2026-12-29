// The flat map: country outlines as SVG paths, from the same shapes as the globe.
import { geoMercator } from "d3-geo";
import shapes from "../assets/globe.json";

type Point = [number, number];
type Polygon = Point[][];
const asia = shapes.asia as unknown as Record<string, Polygon[]>;
const POLAR = 80; // this projection stretches the poles without end

const projection = geoMercator().fitExtent([[12, 12], [788, 508]], {
  type: "MultiPoint",
  coordinates: Object.values(asia).flat(3) as unknown as Point[],
});
const place = ([lon, lat]: Point) =>
  projection([lon, Math.max(-POLAR, Math.min(POLAR, lat))])!.map((n) => n.toFixed(1)).join(",");
const draw = (polygons: Polygon[]) =>
  polygons.flat().map((ring) => `M${ring.map(place).join("L")}Z`).join("");

export const outlines = Object.entries(asia).map(([iso3, polygons]) => ({ iso3, d: draw(polygons) }));
export const elsewhere = draw(shapes.rest as unknown as Polygon[]);
