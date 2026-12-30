import { describe, expect, it } from "vitest";
import { amount, dearest, oneDollar, parseAmount, rateLabel, type MoneyRow } from "./money";

const row = (prices: number | null, year = 2025, rate: number | null = 10): MoneyRow => ({
  iso3: "AAA", code: "AAD", currency: "Test dollar", also: [], note: null, rate,
  prices: prices === null ? null : { value: prices, year }, inflation: null, food: null,
});

describe("money in words", () => {
  it("reads three places after the point where one unit has 1,000 parts", () => {
    expect([parseAmount("12.500", "OMR"), parseAmount("12.500", "IDR"), parseAmount("1.234.500", "KWD"), parseAmount("1,234.500", "KWD")]).toEqual([12.5, 12500, 1234500, 1234.5]);
  });
  it("reads an amount with a point, a decimal comma or thousands", () => {
    expect(["12.5", "12,5", "1,200", "1,234,567.5", " 0 ", ".5"].map((t) => parseAmount(t))).toEqual([12.5, 12.5, 1200, 1234567.5, 0, 0.5]);
    expect(["", "-1", "abc", "1e5", "1,2,3", "."].map((t) => parseAmount(t))).toEqual([null, null, null, null, null, null]);
  });

  it("shows large and small rates in a readable way", () => {
    expect(amount(2032090)).toBe("2,032,090");
    expect(amount(162.355)).toBe("162.36");
    expect(amount(1.30076)).toBe("1.30");
    expect(amount(0.310901)).toBe("0.311");
    expect(oneDollar(row(1, 2025, null))).toBe("No reliable rate");
  });
  it("compares prices only when every country has one for the same year", () => {
    expect(dearest([{ name: "A", row: row(69) }, { name: "B", row: row(32) }])).toBe("Prices in A are about 2.2 times those in B.");
    expect(dearest([{ name: "A", row: row(33) }, { name: "B", row: row(32) }])).toBe("Prices are about the same in A and B.");
    expect(dearest([{ name: "A", row: row(69) }, { name: "B", row: row(32, 2021) }])).toBeNull();
    expect(dearest([{ name: "A", row: row(69) }, { name: "B", row: row(null) }])).toBeNull();
    expect(dearest([{ name: "A", row: row(69) }, { name: "B" }])).toBeNull();
  });
  it("asks for a new check of the rate after two weeks", () => {
    expect(rateLabel("2020-01-01")).toBe("Check due");
    expect(rateLabel("2999-01-01")).toBe("Current");
  });
});
