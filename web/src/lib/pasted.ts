// Reads a pasted list of places, as a chat or a friend writes it. A name we are not sure about is asked back, never guessed.
import { ORDER, find as search, plain, stripKind, type Place } from "./places";
import { kilometres } from "./distance";

export interface Read {
  found: { typed: string; place: Place }[];
  /** Not sure. The names on the right are only ideas. */
  asked: { typed: string; ideas: Place[] }[];
  countries: string[];
}
interface Item { name: string; hints: string[]; unsure?: boolean }

const abroad = new Intl.DisplayNames("en", { type: "region" });
const LAND = Array.from({ length: 26 * 26 }, (_, i) => String.fromCharCode(65 + Math.floor(i / 26), 65 + (i % 26)));
const OUTSIDE = new Set([...LAND.flatMap((code) => { try { const name = abroad.of(code); return name && name !== code ? [plain(name)] : []; } catch { return []; } }), "usa", "uk", "america", "england", "scotland", "wales"]);
/** A town that heads a list of its own never holds a place that lies elsewhere. */
const near = (a: Place, b: Place) => a.iso3 === b.iso3 && kilometres([a.lat, a.lon], [b.lat, b.lon]) <= 30;

export function reader(all: Place[]) {
  const countries = new Map<string, string>();
  const byName = new Map<string, Place[]>();
  const keep = (name: string, p: Place) => { if (name) byName.set(name, [...(byName.get(name) ?? []), p]); };
  for (const p of all) {
    if (p.kind === "country") { for (const n of [p.name, ...p.other]) countries.set(plain(n), p.iso3); continue; }
    if (p.kind === "airport") continue;
    for (const n of new Set([p.name, ...p.other].flatMap((n) => [plain(n), stripKind(n)]))) keep(n, p);
  }
  /** Every place with exactly this name. Its own name counts before an older or other one. */
  const exact = (name: string): Place[] => {
    const wanted = plain(name), bare = stripKind(name);
    const rows = byName.get(wanted) ?? byName.get(bare) ?? [];
    const own = (p: Place) => Number(plain(p.name) !== wanted && stripKind(p.name) !== bare);
    const sorted = [...new Set(rows)].sort((a, b) => own(a) - own(b) || KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || (b.people ?? 0) - (a.people ?? 0));
    // A region with the same name as its own largest town means the town.
    return sorted.filter((p) => !(p.kind === "region" || p.kind === "disputed") || !sorted.some((q) => q !== p && q.kind !== "region" && q.kind !== "disputed" && near(p, q)));
  };
  const country = (text: string) => countries.get(plain(text));
  const inside = (p: Place, text: string) => country(text) === p.iso3 || (!!p.region && stripKind(p.region) === stripKind(text));

  /** The places a name can mean with what stands beside it, or null when that names a land or region where we have none. */
  const meant = ({ name, hints }: Item): Place[] | null => {
    let rows = exact(name);
    for (const hint of hints) {
      const w = plain(hint);
      if (!w) continue;
      const fit = rows.filter((p) => inside(p, hint));
      if (fit.length) rows = fit;
      else if (country(hint) || OUTSIDE.has(w) || all.some((p) => p.kind === "region" && stripKind(p.name) === stripKind(hint))) return null;
    }
    return rows;
  };

  const parts = (line: string): Item[] => {
    const items: Item[] = [];
    const add = (text: string, later: string[] = []) => {
      const inner = [...text.matchAll(/\(([^)]*)\)?/g)].map((m) => m[1]);
      const name = text.replace(/\([^)]*\)?/g, " ").replace(/\s+/g, " ").trim();
      const hints = [...inner, ...later].flatMap((h) => h.split(",")).map((h) => h.trim()).filter(Boolean);
      if (!name) return;
      const last = items.at(-1);
      // "Da Lat, Vietnam" and "Ubud, Bali": the second name only says where the first one is.
      const described = hints.some((h) => country(h) || OUTSIDE.has(plain(h)) || exact(h).length);
      if (last && !described && (exact(last.name).some((p) => inside(p, name)) || (!country(name) && !exact(name).length && OUTSIDE.has(plain(name))))) last.hints.push(name);
      else items.push({ name, hints });
    };
    for (const piece of line.split(/,(?![^(]*\))|\s*[&/]\s*|\s+(?:and|or)\s+/i)) {
      const [first, ...rest] = piece.split(/\s+[–—-]+\s+/);
      if (rest.length && rest.every((r) => exact(r).some((p) => !exact(first).some((q) => q.region && stripKind(q.region) === stripKind(p.name))))) [first, ...rest].forEach((r) => add(r));
      else add(first, rest);
    }
    // "San Fernando, La Union": the second name probably says which one, and we do not know it.
    const [one, two] = items;
    if (items.length === 2 && exact(one.name).length && !exact(two.name).length && !country(two.name) && !two.hints.length) return [{ name: one.name, hints: [two.name], unsure: true }];
    return items;
  };

  const lines = (text: string): Item[] => text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_#`>~|]+(?=\d)/g, "\n").replace(/[*_`~#>]/g, " ").replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u200d]/gu, " ")
    .replace(/(^|\s)\(?\d{1,2}(?:[.)]|\ufe0f?\u20e3)\s*(?=[\p{L}(])/gu, "\n").replace(/[\ufe0f\u20e3]/g, "")
    .split(/[\n;|•·●▪]/).map((l) => l.replace(/^\s*(?:[-–—+]\s*|\d{1,2}\s+(?=\p{L}))+/u, "").replace(/[.!?]+\s*$/, "").trim()).filter((l) => /\p{L}{2}/u.test(l))
    .flatMap((line) => {
      const [, before, after] = /^([^:]*):\s*(.*)$/.exec(line) ?? [];
      if (after === undefined) return parts(line);
      if (!after.trim()) return []; // "Here are some ideas:"
      if (exact(before.replace(/\(.*/, "")).length && !parts(after).every((i) => exact(i.name).length)) return parts(before);
      const land = country(before);
      return parts(after).map((i) => (land && !i.hints.length ? { ...i, hints: [before] } : i));
    });

  return {
    others: (place: Place) => exact(place.name).filter((p) => p !== place && !near(p, place)),
    read(text: string): Read {
      const out: Read = { found: [], asked: [], countries: [] };
      for (const item of lines(text)) {
        const typed = [item.name, ...item.hints.filter((h) => country(h) || OUTSIDE.has(plain(h)) || h.length < 25)].join(", ");
        const rows = item.unsure ? null : meant(item);
        if (rows?.length) { if (!out.found.some((f) => f.place === rows[0])) out.found.push({ typed, place: rows[0] }); continue; }
        if (rows && country(item.name)) { out.countries.push(item.name); continue; }
        if (out.asked.some((a) => plain(a.typed) === plain(typed))) continue;
        const ideas = item.unsure ? exact(item.name).slice(0, 3) : rows === null ? [] : search(all, item.name, 12).filter((p) => p.kind !== "airport" && p.kind !== "country").slice(0, 3);
        out.asked.push({ typed, ideas });
      }
      return out;
    },
  };
}

/** An island first, because "Bali" means the island. A town before the region around it. */
const KINDS = ["island", ...ORDER.filter((k) => ["city", "town"].includes(k)), ...ORDER.filter((k) => !["island", "city", "town"].includes(k))];
