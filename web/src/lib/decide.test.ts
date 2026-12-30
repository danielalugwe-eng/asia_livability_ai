import { expect, test } from "vitest";
import { questions } from "./decide";

test("each kind of reader gets about a dozen questions, with their own among them", () => {
  const ids = (who: Parameters<typeof questions>[0]) => questions(who).map((q) => q.id);
  for (const who of ["alone", "family", "retired"] as const) {
    expect(ids(who).length).toBeGreaterThanOrEqual(10);
    expect(ids(who).length).toBeLessThanOrEqual(14);
    expect(new Set(ids(who)).size).toBe(ids(who).length);
  }
  expect(ids("family")).toContain("school");
  expect(ids("alone")).not.toContain("school");
  expect(ids("retired")).toContain("pension");
});
