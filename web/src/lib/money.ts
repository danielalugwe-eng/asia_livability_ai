// Money facts in words. They stand beside the score and never change it.
import type { Core, Money } from "./data";
import { factLabel, type Label } from "./view";

export type MoneyRow = Money["countries"][number];

export const moneyOf = (core: Core, iso3: string): MoneyRow | undefined => core.money?.countries.find((r) => r.iso3 === iso3);

/** One unit has 1,000 parts, so "12.500" is twelve and a half. */
const THREE = new Set(["KWD", "BHD", "OMR", "JOD"]);

/** "12.5", "12,5", "1,200", "500.000" and "5 000 000" are all understood. A mark before exactly three digits parts
    thousands, as people write prices in Indonesia or Viet Nam. Null when it is not a number, zero or more. */
export function parseAmount(text: string, code = ""): number | null {
  const typed = text.trim().replace(/(?<=\d)\s(?=\d{3}(\D|$))/g, "");
  if (THREE.has(code) && /^\d+\.\d{3}$/.test(typed)) return Number(typed);
  const plain = /^[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(typed) ? typed.replaceAll(",", "")
    : /^[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(typed) ? typed.replaceAll(".", "").replace(",", ".") : typed.replace(",", ".");
  return /^(\d+\.?\d*|\.\d+)$/.test(plain) ? Number(plain) : null;
}

export const amount = (value: number) =>
  value.toLocaleString("en", value >= 100_000 ? { maximumFractionDigits: 0 } : value >= 1 ? { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 } : { maximumSignificantDigits: 3 });

export const oneDollar = (row: MoneyRow) => (row.rate === null ? "No reliable rate" : `${amount(row.rate)} ${row.code}`);

const FRESH = 3; // years, as in the score

/** A figure up to three years old. An older one is still shown, with its year. */
export const recent = (core: Core, year: number) => year >= Number(core.money!.checked.slice(0, 4)) - FRESH;

/** The price level as money, which is easier to picture than an index. */
export const basket = (row: MoneyRow) => (row.prices ? `$${Math.round(row.prices.value)}` : null);

/** Rates move, so they need a new check after two weeks. */
export function rateLabel(day: string): Label {
  const due = new Date(`${day}T00:00:00Z`);
  due.setUTCDate(due.getUTCDate() + 14);
  return factLabel(due.toISOString().slice(0, 10));
}

/** One sentence that compares the dearest and the cheapest. Only for prices of the same year. */
export function dearest(rows: { name: string; row?: MoneyRow }[]): string | null {
  const known = rows.filter((r) => r.row?.prices).sort((a, b) => b.row!.prices!.value - a.row!.prices!.value);
  if (known.length < 2 || known.length < rows.length || new Set(known.map((r) => r.row!.prices!.year)).size > 1) return null;
  const [top, low] = [known[0], known.at(-1)!];
  const times = top.row!.prices!.value / low.row!.prices!.value;
  if (times < 1.1) return `Prices are about the same in ${top.name} and ${low.name}.`;
  return `Prices in ${top.name} are about ${times.toFixed(1)} times those in ${low.name}.`;
}
