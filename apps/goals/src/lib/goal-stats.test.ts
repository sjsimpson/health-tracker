import { describe, expect, it } from "vitest";

import { hitRate, liveStreak, targetLabel } from "./goal-stats";

describe("targetLabel", () => {
  it("describes a daily check-off goal", () => {
    expect(
      targetLabel({
        targetValue: null,
        targetDirection: null,
        unit: null,
        daysPerWeek: 7,
      })
    ).toBe("daily");
  });

  it("describes a numeric weekly goal", () => {
    expect(
      targetLabel({
        targetValue: "10000",
        targetDirection: "over",
        unit: "steps",
        daysPerWeek: 5,
      })
    ).toBe("≥ 10,000 steps · 5× a week");
  });

  it("uses ≤ for under targets", () => {
    expect(
      targetLabel({
        targetValue: "2000",
        targetDirection: "under",
        unit: "kcal",
        daysPerWeek: 7,
      })
    ).toBe("≤ 2,000 kcal · daily");
  });
});

describe("hitRate", () => {
  const base = { createdOn: "2026-10-01", today: "2026-12-04" };

  it("is hits over expected days in the last 4 weeks", () => {
    const completedDates = [
      "2026-11-21",
      "2026-11-22",
      "2026-11-23",
      "2026-11-24",
      "2026-11-25",
      "2026-11-26",
      "2026-11-27",
      "2026-11-28",
      "2026-11-29",
      "2026-11-30",
    ];
    expect(hitRate({ ...base, completedDates, daysPerWeek: 7 })).toBeCloseTo(
      10 / 28
    );
  });

  it("caps at 100% when a 3x/week goal is hit more often", () => {
    const completedDates = [
      "2026-12-04",
      "2026-12-03",
      "2026-12-02",
      "2026-12-01",
      "2026-11-30",
      "2026-11-29",
      "2026-11-28",
      "2026-11-27",
      "2026-11-26",
      "2026-11-25",
      "2026-11-24",
      "2026-11-23",
      "2026-11-22",
    ];
    expect(hitRate({ ...base, completedDates, daysPerWeek: 3 })).toBe(1);
  });

  it("only counts days since the goal started", () => {
    expect(
      hitRate({
        completedDates: ["2026-12-03", "2026-12-04"],
        daysPerWeek: 7,
        createdOn: "2026-12-03",
        today: "2026-12-04",
      })
    ).toBe(1);
  });

  it("ignores entries outside the window", () => {
    expect(
      hitRate({ ...base, completedDates: ["2026-10-15"], daysPerWeek: 7 })
    ).toBe(0);
  });
});

describe("liveStreak", () => {
  const today = "2026-12-13";
  const streak = (lastCompletedDate: string | null) => ({
    currentStreak: 5,
    lastCompletedDate,
  });

  it("keeps a streak done today or yesterday", () => {
    expect(liveStreak(streak("2026-12-13"), today)).toBe(5);
    expect(liveStreak(streak("2026-12-12"), today)).toBe(5);
  });

  it("drops a streak that lapsed before yesterday", () => {
    expect(liveStreak(streak("2026-12-11"), today)).toBe(0);
  });

  it("is zero with no streak yet", () => {
    expect(liveStreak(null, today)).toBe(0);
    expect(liveStreak(streak(null), today)).toBe(0);
  });
});
