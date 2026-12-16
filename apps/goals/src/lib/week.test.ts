import { describe, expect, it } from "vitest";

import { weekdayLetters, weekStartOf } from "./week";

describe("weekStartOf", () => {
  it("reads Sunday as 0 and treats anything else, or no profile, as Monday", () => {
    expect(weekStartOf({ weekStartsOn: 0 })).toBe(0);
    expect(weekStartOf({ weekStartsOn: 1 })).toBe(1);
    expect(weekStartOf(null)).toBe(1);
  });
});

describe("weekdayLetters", () => {
  it("rotates the header to the first day of the week", () => {
    expect(weekdayLetters(1).join("")).toBe("MTWTFSS");
    expect(weekdayLetters(0).join("")).toBe("SMTWTFS");
  });
});
