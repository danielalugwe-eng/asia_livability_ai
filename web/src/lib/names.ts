// The country names written over the map: which words, how big, and which ones fit.
const EVERYDAY: Record<string, string> = {
  ARE: "UAE", BRN: "Brunei", IRN: "Iran", KGZ: "Kyrgyzstan", KOR: "South Korea", LAO: "Laos", PRK: "North Korea",
  SYR: "Syria", TUR: "Türkiye", VNM: "Vietnam", YEM: "Yemen",
};
export const mapName = (iso3: string, name: string) => EVERYDAY[iso3] ?? name;

/** Letter height in pixels for a country of this many square degrees. */
export const letters = (area: number) => Math.round(Math.min(21, 11.5 + 0.36 * Math.sqrt(area)));

export interface Label { id: string; x: number; y: number; w: number; h: number } // x and y are the middle
export interface Box { left: number; right: number; top: number; bottom: number }
const GAP = 4;

/** The names that fit. Earlier ones win; a name never touches another one, a button, or the edge. */
export function spread(labels: Label[], taken: Box[], room?: { w: number; h: number }): Set<string> {
  const boxes = [...taken];
  const fit = new Set<string>();
  for (const { id, x, y, w, h } of labels) {
    const box = { left: x - w / 2, right: x + w / 2, top: y - h / 2, bottom: y + h / 2 };
    if (room && (box.left < 0 || box.top < 0 || box.right > room.w || box.bottom > room.h)) continue;
    if (boxes.some((b) => box.left < b.right + GAP && box.right > b.left - GAP && box.top < b.bottom + GAP / 2 && box.bottom > b.top - GAP / 2)) continue;
    boxes.push(box);
    fit.add(id);
  }
  return fit;
}

/** The nearest free place for a name that must be seen. If there is none, it stays where it is. */
export function aside(label: Label, taken: Box[], room: { w: number; h: number }): Label {
  for (let far = 0; far <= 120; far += 6) {
    for (let turn = 0; turn < (far ? 12 : 1); turn++) {
      const angle = Math.PI / 2 + (turn * Math.PI) / 6; // downwards first
      const moved = far ? { ...label, x: label.x + far * Math.cos(angle), y: label.y + far * Math.sin(angle) } : label;
      if (spread([moved], taken, room).size) return moved;
    }
  }
  return label;
}
