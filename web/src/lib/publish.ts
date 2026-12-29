import type { Change, Country } from "./data";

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

/** The public list of changes. An entry about an unapproved part of a country file would give its value away. */
export function withoutDraftChanges(changes: Change[], countries: Country[]): Change[] {
  const files = new Map(countries.map((c) => [c.iso3, c]));
  return changes.filter(({ iso3, section }) => {
    const country = files.get(iso3);
    if (!country) return false; // nothing says it was approved
    const facts = country.facts as Record<string, { status: string } | undefined>;
    const part = facts[section] ?? (section === "history" || section === "analysis" ? country[section] : undefined);
    return part?.status === "approved";
  });
}
