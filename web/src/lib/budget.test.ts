import { expect, test } from "vitest";
import { total } from "./budget";

test("the lines are added, and an empty line costs nothing", () => {
  expect(total({})).toEqual({ sum: 0, wrong: [] });
  expect(total({ rent: "5000", food: " 1500.5 ", school: "" })).toEqual({ sum: 6500.5, wrong: [] });
});

test("prices written the Indonesian or Vietnamese way are understood", () => {
  expect(total({ rent: "9.000.000", food: "500.000", transport: "1.500", other: "5 000 000" })).toEqual({ sum: 14_501_500, wrong: [] });
  expect(total({ food: "0.500" }).sum).toBe(0.5);
  expect(total({ food: "1.234,50" }).sum).toBe(1234.5);
});

test("a line that is not a number is named", () => {
  expect(total({ rent: "5000", food: "a lot", other: "-3" })).toEqual({ sum: 5000, wrong: ["food", "other"] });
});
