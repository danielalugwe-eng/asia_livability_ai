import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Change, Country } from "./data";
import { withoutDraftChanges, withoutDrafts } from "./publish";

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf-8")) as Country;

describe("the public copy of a country file", () => {
  it("keeps approved text and empties drafts", () => {
    const country = read("../../../tests/fixtures/data/countries/XAA.json");
    country.fun_facts = [
      { text: "Approved words", source_url: "https://example.org/a", checked: "2026-12-25", status: "approved" },
      { text: "Secret words", source_url: "https://example.org/b", checked: "2026-12-25", status: "draft" },
    ];
    country.history = { ...country.history, text: "Secret words", status: "draft" };
    const result = withoutDrafts(country);
    expect(JSON.stringify(result)).not.toContain("Secret words");
    expect(result.fun_facts.map((f) => f.text)).toEqual(["Approved words"]);
    expect(result.history.status).toBe("draft"); // the page still says "Under review"
  });
  it("would hide every text of the real files if it were a draft", () => {
    const folder = new URL("../../public/data/countries/", import.meta.url);
    for (const name of readdirSync(folder)) {
      const country = read(`../../public/data/countries/${name}`);
      const parts = [country.history, country.analysis, ...country.fun_facts, ...country.places, ...Object.values(country.facts)];
      for (const part of parts) part.status = "draft";
      const hidden = withoutDrafts(country);
      const published = JSON.stringify(hidden);
      const texts = [
        country.history.text, country.analysis.summary,
        ...country.fun_facts.map((f) => f.text), ...country.places.map((p) => p.description),
      ].filter(Boolean);
      expect(texts.length, name).toBeGreaterThan(3);
      for (const text of texts) expect(published, name).not.toContain(JSON.stringify(text).slice(1, -1));
      for (const [key, fact] of Object.entries(hidden.facts)) expect(fact.value, `${name} ${key}`).toBeNull();
    }
  });
});

describe("the public list of changes", () => {
  it("drops entries about parts that are still drafts", () => {
    const country = read("../../../tests/fixtures/data/countries/XAA.json");
    const fact = { value: "secret", status: "draft" as const, source_url: null, checked: "2026-12-25", next_check: "2027-12-25" };
    country.facts = { capital: { ...fact, status: "approved" }, exchange_rate: fact };
    country.analysis = { ...country.analysis, status: "draft" };
    const entry = (section: string, iso3 = "XAA"): Change =>
      ({ iso3, section, date: "2026-12-25", before: 1, after: 2, reason: "", source_url: "https://example.org" });
    const all = [entry("capital"), entry("exchange_rate"), entry("analysis"), entry("unknown"), entry("capital", "ZZZ")];
    expect(withoutDraftChanges(all, [country]).map((c) => c.section)).toEqual(["capital"]);
  });
});
