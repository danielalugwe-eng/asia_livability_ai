// Where the reader looks at the globe from: above a place, at a distance.
import { countries, onSphere, type Point } from "./globe";

export interface View { lon: number; lat: number; far: number } // far: distance to the surface
export const NEAREST = 0.45;
export const FARTHEST = 6;
export const LENS = 32; // degrees
const TILT = 34; // close up, look from the south so that the height of the blocks shows
const ROOF = 0.045; // close up, aim at the top of a typical block and not at its foot
const rad = Math.PI / 180;
const between = (low: number, n: number, high: number) => Math.min(high, Math.max(low, n));
/** A tall narrow screen shows less from side to side, so step back. */
const narrow = (aspect: number) => Math.max(1, 1.1 / aspect);

export const home = (aspect: number): View => ({ lon: 88, lat: 17, far: Math.min(FARTHEST, 2.75 * narrow(aspect)) });

/** A view that holds all the given countries. */
export function around(codes: string[], aspect: number): View {
  const shapes = codes.flatMap((code) => countries.get(code) ?? []);
  if (!shapes.length) return home(aspect);
  const sum = shapes.map((s) => onSphere(...s.centre)).reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
  const size = Math.hypot(...sum);
  const unit = sum.map((n) => n / size);
  const reach = Math.max(...shapes.flatMap((s) => {
    const points: Point[] = shapes.length > 1 ? [s.centre] : s.polygons.flat(2);
    return points.map((p) => Math.acos(between(-1, onSphere(...p).reduce((d, n, i) => d + n * unit[i], 0), 1)));
  }));
  return {
    lon: Math.atan2(unit[0], unit[2]) / rad,
    lat: Math.asin(unit[1]) / rad,
    far: between(0.75, (reach / Math.tan((LENS / 2) * rad)) * 1.25, 2.75) * narrow(aspect),
  };
}

export const clamp = (v: View): View => ({ lon: v.lon, lat: between(-75, v.lat, 80), far: between(NEAREST, v.far, FARTHEST) });

/** Moves part of the way to the goal, the short way round. Arrives exactly. */
export function toward(now: View, goal: View, share: number): View {
  const turn = ((((goal.lon - now.lon + 180) % 360) + 360) % 360) - 180;
  const gaps = [turn, goal.lat - now.lat, goal.far - now.far];
  if (share >= 1 || (Math.abs(gaps[0]) < 0.05 && Math.abs(gaps[1]) < 0.05 && Math.abs(gaps[2]) < 0.001)) return { ...goal };
  return { lon: now.lon + gaps[0] * share, lat: now.lat + gaps[1] * share, far: now.far + gaps[2] * share };
}

export function eye({ lon, lat, far }: View) {
  const up = onSphere(lon, lat);
  const north = onSphere(lon, lat + 90);
  const near = between(0, (2.2 - far) / 1.2, 1);
  const tilt = TILT * near * near * (3 - 2 * near) * rad;
  const target = up.map((n) => n * (1 + ROOF * near)) as [number, number, number];
  const position = target.map((n, i) => n + far * (up[i] * Math.cos(tilt) - north[i] * Math.sin(tilt)));
  return { target, position: position as [number, number, number], up: north };
}
