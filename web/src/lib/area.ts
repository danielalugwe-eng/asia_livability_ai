// Size and middle of a country outline, in degrees.
export type Point = [number, number]; // longitude, latitude
export type Polygon = Point[][]; // the outline, then any holes

export const size = (ring: Point[]) =>
  Math.abs(ring.reduce((sum, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return sum + x * v - u * y; }, 0)) / 2;

export const largestOf = (all: Polygon[]) => all.reduce((a, b) => (size(b[0]) > size(a[0]) ? b : a))[0];

/** The middle of the area. The average of the outline would lean towards a ragged coast. */
export function middleOf(ring: Point[]): Point {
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
