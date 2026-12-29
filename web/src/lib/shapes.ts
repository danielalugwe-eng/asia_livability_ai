// Country outlines, colours and block heights shared by the flat map and the 3D map.
import { geoMercator, geoPath } from "d3-geo";
import asia from "../assets/asia.json";

// One blue, light to dark. The legend and the ranked list carry the numbers.
export const STEPS = ["#cde2fb", "#9ec5f4", "#5598e7", "#256abf", "#0d366b"];
export const NO_DATA = "#c3c1b7";
export const step = (value: number) => STEPS[Math.min(4, Math.floor(value / 20))];

type Outline = GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon, { iso3: string }>;
export const shapes = asia as unknown as { type: "FeatureCollection"; features: Outline[] };
const SIZE: [number, number] = [800, 520];
const projection = geoMercator().fitSize(SIZE, shapes);
export const path = geoPath(projection);

// 3D units: the map is 8 wide, its middle is at 0, and a score of 100 is 0.9 high.
const SCALE = 100;
const TALLEST = 0.9;
export const FLAT = 0.02;
/** Starts at zero, so a block twice as tall means twice the score. */
export const height = (score: number | null) => (score === null ? FLAT : Math.max(FLAT, (score / 100) * TALLEST));

export type Point = [number, number];
const place = ([x, y]: Point): Point => [(x - SIZE[0] / 2) / SCALE, (SIZE[1] / 2 - y) / SCALE];
const TOO_SMALL = 12; // square pixels on the 800 by 520 map

/** Each polygon is a list of rings: the outline first, then any holes. */
export const blocks = shapes.features.map((feature) => {
  const { geometry } = feature;
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return {
    iso3: feature.properties.iso3,
    polygons: polygons.map((rings) => rings.map((ring) => ring.map((p) => place(projection(p as Point)!)))),
    centre: place(path.centroid(feature)),
    column: path.area(feature) < TOO_SMALL,
  };
});
export type Block = (typeof blocks)[number];
