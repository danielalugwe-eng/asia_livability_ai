import type { Country } from "./data";

/** The copy of a country file that anyone may download: unapproved words and values are removed. */
export function withoutDrafts(country: Country): Country {
  const { history, analysis } = country;
  const approved = <T extends { status: string }>(items: T[]) => items.filter((item) => item.status === "approved");
  return {
    ...country,
    facts: Object.fromEntries(
      Object.entries(country.facts).map(([key, fact]) => [
        key,
        fact.status === "approved" ? fact : { ...fact, value: null, source_url: null },
      ]),
    ),
    history: history.status === "approved" ? history : { ...history, text: "", sources: [] },
    analysis:
      analysis.status === "approved"
        ? analysis
        : { summary: "", strengths: [], weaknesses: [], what_changed: [], uncertain: [], status: "draft", sources: [] },
    fun_facts: approved(country.fun_facts),
    places: approved(country.places),
  };
}
