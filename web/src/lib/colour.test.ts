import { describe, expect, it } from "vitest";
import { colourOf, NO_DATA, RAMP } from "./colour";

const light = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);

describe("the score colours", () => {
  it("change exactly at the limits shown in the legend", () => {
    expect([0, 39.9, 40, 59.9, 60, 80, 100].map(colourOf)).toEqual([0, 0, 1, 2, 3, 5, 5].map((i) => RAMP[i].hex));
    expect(colourOf(null)).toBe(NO_DATA);
  });
  it("get lighter at every step and stand out from the sea at its brightest, measured on screen", () => {
    const steps = RAMP.map((band) => light(band.hex));
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect((steps[0] + 0.05) / (light("#073746") + 0.05)).toBeGreaterThan(3);
  });
});
