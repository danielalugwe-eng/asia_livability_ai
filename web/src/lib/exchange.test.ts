import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import type { Core } from "./data";
import { coins, convert, rule } from "./exchange";

const at = (name: string) => JSON.parse(readFileSync(new URL(`../../public/data/${name}`, import.meta.url), "utf-8"));
const core = { manifest: at("manifest.json"), money: at("money.json") } as Core;
const all = coins(core);
const coin = (code: string) => all.find((c) => c.code === code)!;

describe("the currency calculator", () => {
  test("holds every currency once, the popular ones first", () => {
    expect(new Set(all.map((c) => c.code)).size).toBe(all.length);
    expect(all.slice(0, 3).map((c) => c.code)).toEqual(["USD", "EUR", "GBP"]);
    for (const row of core.money!.countries) expect(all.map((c) => c.code)).toContain(row.code);
  });
  test("names every country that uses a currency", () => {
    expect(coin("ILS").where).toHaveLength(2);
    expect(coin("USD").where).toEqual(["Timor-Leste"]);
    expect(coin("EUR").where).toEqual([]);
  });
  test("goes from any currency to any other through the dollar", () => {
    const [eur, thb] = [coin("EUR"), coin("THB")];
    expect(convert(100, coin("USD"), thb)).toBeCloseTo(100 * thb.rate!);
    expect(convert(100, eur, thb)).toBeCloseTo((100 / eur.rate!) * thb.rate!);
    expect(convert(convert(100, eur, thb)!, thb, eur)).toBeCloseTo(100);
    expect(convert(7, thb, thb)).toBe(7);
  });
  test("gives no answer where there is no reliable rate", () => {
    expect(convert(100, coin("USD"), coin("KPW"))).toBeNull();
    expect(convert(100, coin("YER"), coin("EUR"))).toBeNull();
    expect(coin("KPW").notes).toHaveLength(1);
  });
  test("offers round amounts that people meet in the shop", () => {
    expect(rule(coin("IDR"), coin("USD"))[0]).toBe(10_000);
    expect(rule(coin("USD"), coin("IDR"))[0]).toBe(1);
    expect(rule(coin("KWD"), coin("USD"))[0]).toBe(1);
  });
});
