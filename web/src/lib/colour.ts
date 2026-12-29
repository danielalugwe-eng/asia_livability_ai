// One colour scale for every score on the site. Lighter always means better, also for colour-blind readers.
export const RAMP = [
  { from: 0, text: "Under 40", hex: "#6479BC" },
  { from: 40, text: "40–50", hex: "#4A92BE" },
  { from: 50, text: "50–60", hex: "#4DAEB0" },
  { from: 60, text: "60–70", hex: "#86C49A" },
  { from: 70, text: "70–80", hex: "#D2CE7E" },
  { from: 80, text: "80 and over", hex: "#FFEDB5" },
];
export const NO_DATA = "#8C999B";
export const colourOf = (score: number | null) =>
  score === null ? NO_DATA : RAMP.findLast((band) => score >= band.from)!.hex;
