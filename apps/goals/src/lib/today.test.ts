import { describe, expect, it } from "vitest";

import { dailyLine, perfectDayStreak } from "./today";

describe("perfectDayStreak", () => {
  const days = (entries: [string, boolean][]) => new Map(entries);

  it("counts today when it's already perfect", () => {
    expect(
      perfectDayStreak(
        days([
          ["2026-12-04", true],
          ["2026-12-03", true],
          ["2026-12-02", false],
        ]),
        "2026-12-04"
      )
    ).toBe(2);
  });

  it("doesn't break the streak because today isn't done yet", () => {
    expect(
      perfectDayStreak(
        days([
          ["2026-12-04", false],
          ["2026-12-03", true],
          ["2026-12-02", true],
          ["2026-12-01", true],
        ]),
        "2026-12-04"
      )
    ).toBe(3);
  });

  it("is zero with no perfect days", () => {
    expect(perfectDayStreak(days([]), "2026-12-04")).toBe(0);
  });

  it("walks back across a month", () => {
    expect(
      perfectDayStreak(
        days([
          ["2026-12-01", true],
          ["2026-11-30", true],
        ]),
        "2026-12-01"
      )
    ).toBe(2);
  });
});

describe("dailyLine", () => {
  const base = { perfectStreak: 0, today: "2026-12-01" };

  it("names the weekday on a perfect day", () => {
    expect(dailyLine({ ...base, done: 4, total: 4 })).toBe(
      "Every box checked. A perfect Tuesday."
    );
  });

  it("calls out a run of perfect days", () => {
    expect(dailyLine({ ...base, done: 4, total: 4, perfectStreak: 5 })).toBe(
      "5 perfect days in a row. The page is filling up."
    );
  });

  it("counts what's left mid-day", () => {
    expect(dailyLine({ ...base, done: 1, total: 4 })).toBe("1 down, 3 to go.");
  });

  it("starts the day plainly", () => {
    expect(dailyLine({ ...base, done: 0, total: 4 })).toBe(
      "Plenty of day left."
    );
  });

  it("handles no goals", () => {
    expect(dailyLine({ ...base, done: 0, total: 0 })).toBe(
      "Nothing here yet. The page is all yours."
    );
  });
});
