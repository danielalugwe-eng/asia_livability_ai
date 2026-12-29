// How far two airports are, and a careful guess at the flying time. It says nothing about real routes.
const RADIUS = 6371; // kilometres
const FAST = 900, SLOW = 750; // kilometres an hour over the whole way
const SHORTEST = 150;
export const LONGEST = 16_000; // the longest flights today are a little over 15,300 km

type Spot = readonly [number, number]; // latitude, longitude

/** The straight line over the globe. */
export function kilometres([lat1, lon1]: Spot, [lat2, lon2]: Spot): number {
  const turn = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * turn) / 2) ** 2
    + Math.cos(lat1 * turn) * Math.cos(lat2 * turn) * Math.sin(((lon2 - lon1) * turn) / 2) ** 2;
  return 2 * RADIUS * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** From and to, in hours, rounded outwards to half hours. Take-off and landing add a little. */
export function flyingTime(km: number): [number, number] | null {
  if (km < SHORTEST || km > LONGEST) return null;
  return [Math.max(0.5, Math.floor((km / FAST + 0.3) * 2) / 2), Math.ceil((km / SLOW + 0.8) * 2) / 2];
}

export const hours = (value: number) => (Number.isInteger(value) ? `${value}` : value < 1 ? "½" : `${Math.floor(value)}½`);
