// Turns country outlines into blocks on a sphere of radius 1.
import { ShapeUtils, Vector2 } from "three";
import shapes from "../assets/globe.json";

export type Point = [number, number]; // longitude, latitude
export type Polygon = Point[][]; // the outline, then any holes

const PIECE = 2.5; // degrees; longer edges would cut through the curve of the globe
const DEEP = 0.92; // walls start inside the globe, so stretching a block never shows its base
/** A score of 100 rises this far above the surface. Blocks start at zero, so twice the score is twice the height. */
export const TALLEST = 0.07;
const NO_SCORE = 0.002;
const ISLET = 0.06; // square degrees; smaller pieces of a large country would only be specks
const TINY = 0.35; // a country smaller than this is drawn as a round peg
const FOOT = 0.2; // walls run from dark at the foot to lighter at the top
const RIM = 0.72;
export const lift = (score: number | null) => 1 + (score === null ? NO_SCORE : Math.max(NO_SCORE, (score / 100) * TALLEST));

export function onSphere(lon: number, lat: number, radius = 1): [number, number, number] {
  const a = (lon * Math.PI) / 180;
  const b = (lat * Math.PI) / 180;
  return [radius * Math.cos(b) * Math.sin(a), radius * Math.sin(b), radius * Math.cos(b) * Math.cos(a)];
}

const size = (ring: Point[]) =>
  Math.abs(ring.reduce((sum, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return sum + x * v - u * y; }, 0)) / 2;

/** The middle of the area. The average of the outline would lean towards a ragged coast. */
function middleOf(ring: Point[]): Point {
  let [x, y, total] = [0, 0, 0];
  ring.forEach(([a, b], i) => {
    const [c, d] = ring[(i + 1) % ring.length];
    const part = a * d - c * b;
    x += (a + c) * part;
    y += (b + d) * part;
    total += 3 * part;
  });
  return [x / total, y / total];
}

export interface CountryShape { iso3: string; polygons: Polygon[]; centre: Point; tiny: boolean }
export const countries = new Map(
  Object.entries(shapes.asia as unknown as Record<string, Polygon[]>).map(([iso3, all]): [string, CountryShape] => {
    const largest = [...all].sort((a, b) => size(b[0]) - size(a[0]))[0][0];
    const polygons = size(largest) > 2 ? all.filter((p) => size(p[0]) >= ISLET) : all;
    const centre = middleOf(largest);
    return [iso3, { iso3, polygons, centre, tiny: size(largest) < TINY }];
  }),
);
export const rest = shapes.rest as unknown as Polygon[];

const long = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]) > PIECE;
const middle = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Splits every long edge at its middle. Neighbours split a shared edge alike, so no gaps open. */
function split(a: Point, b: Point, c: Point, out: Point[]): void {
  const ab = long(a, b), bc = long(b, c), ca = long(c, a);
  if (!ab && !bc && !ca) out.push(a, b, c);
  else if (ab && bc && ca) {
    const [p, q, r] = [middle(a, b), middle(b, c), middle(c, a)];
    split(a, p, r, out); split(p, b, q, out); split(r, q, c, out); split(p, q, r, out);
  } else if (ab) { const p = middle(a, b); split(a, p, c, out); split(p, b, c, out); }
  else if (bc) { const p = middle(b, c); split(b, p, a, out); split(p, c, a, out); }
  else { const p = middle(c, a); split(c, p, b, out); split(p, a, b, out); }
}

/** The curved top surface only, as triangles. */
export function cap(polygon: Polygon): Float32Array {
  const rings = polygon.map((ring) => ring.map(([x, y]) => new Vector2(x, y)));
  const points = polygon.flat();
  const flat: Point[] = [];
  for (const [i, j, k] of ShapeUtils.triangulateShape(rings[0], rings.slice(1))) {
    const [a, b, c] = [points[i], points[j], points[k]];
    const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (turn > 0) split(a, b, c, flat); // seen from outside, corners must run anticlockwise
    else split(a, c, b, flat);
  }
  return new Float32Array(flat.flatMap(([lon, lat]) => onSphere(lon, lat)));
}

/** The outline as pairs of points, cut fine enough to follow the globe. */
export function outline(polygons: Polygon[]): Float32Array {
  const line: number[] = [];
  for (const ring of polygons.flat()) {
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      const steps = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / PIECE));
      for (let s = 0; s < steps; s++) {
        const at = (t: number) => onSphere(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
        line.push(...at(s / steps), ...at((s + 1) / steps));
      }
    });
  }
  return new Float32Array(line);
}

/** A block: its curved top, and walls that reach down into the globe. `shade` darkens the walls. */
export function solid(polygons: Polygon[]): { positions: Float32Array; normals: Float32Array; shade: Float32Array } {
  const tops = polygons.map(cap);
  const edge = outline(polygons);
  const top = tops.reduce((sum, t) => sum + t.length, 0);
  const positions = new Float32Array(top + edge.length * 3);
  const shade = new Float32Array(positions.length).fill(1);
  let at = 0;
  for (const t of tops) { positions.set(t, at); at += t.length; }
  for (let i = 0; i < edge.length; i += 6) {
    const a = [...edge.subarray(i, i + 3)];
    const b = [...edge.subarray(i + 3, i + 6)];
    const [p, q] = [a, b].map((v) => v.map((n) => n * DEEP));
    for (const [point, light] of [[a, RIM], [p, FOOT], [b, RIM], [b, RIM], [p, FOOT], [q, FOOT]] as const) {
      positions.set(point, at);
      shade.fill(light, at, at + 3);
      at += 3;
    }
  }
  // Light every point as if it faced straight up: true wall directions make ragged coasts flicker.
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    const length = Math.hypot(positions[i], positions[i + 1], positions[i + 2]);
    for (let k = 0; k < 3; k++) normals[i + k] = positions[i + k] / length;
  }
  return { positions, normals, shade };
}
