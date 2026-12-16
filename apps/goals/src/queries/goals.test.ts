import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@repo/db";

import {
  calculateCurrentStreak,
  getCalendarData,
  getGoalChartData,
  getWeekBounds,
} from "./goals";

vi.mock("@repo/db", () => ({
  db: {
    query: {
      goals: { findMany: vi.fn() },
      goalEntries: { findMany: vi.fn() },
    },
  },
}));

const findGoals = vi.mocked(db.query.goals.findMany);
const findEntries = vi.mocked(db.query.goalEntries.findMany);

type Entry = { date: string; value?: string | null; completed?: boolean };

function entries(list: Entry[]) {
  findEntries.mockResolvedValue(
    list.map((e) => ({
      goalId: "g1",
      value: e.value ?? null,
      completed: e.completed ?? true,
      ...e,
    })) as never
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getWeekBounds", () => {
  it("runs Sunday to Saturday when the week starts on Sunday", () => {
    expect(getWeekBounds("2026-12-03", 0)).toEqual({
      start: "2026-11-29",
      end: "2026-12-05",
    });
    expect(getWeekBounds("2026-12-06", 0).start).toBe("2026-12-06");
  });

  it("runs Monday to Sunday", () => {
    expect(getWeekBounds("2026-12-03", 1)).toEqual({
      start: "2026-11-30",
      end: "2026-12-06",
    });
  });

  it("keeps a Sunday in the week that started the Monday before", () => {
    expect(getWeekBounds("2026-12-06", 1)).toEqual({
      start: "2026-11-30",
      end: "2026-12-06",
    });
  });

  it("spans a month boundary", () => {
    expect(getWeekBounds("2026-10-01", 1)).toEqual({
      start: "2026-09-28",
      end: "2026-10-04",
    });
  });

  it("spans a year boundary", () => {
    expect(getWeekBounds("2027-01-01", 1)).toEqual({
      start: "2026-12-28",
      end: "2027-01-03",
    });
  });

  it("is unaffected by the spring DST change", () => {
    expect(getWeekBounds("2026-03-08", 1)).toEqual({
      start: "2026-03-02",
      end: "2026-03-08",
    });
    expect(getWeekBounds("2026-03-09", 1)).toEqual({
      start: "2026-03-09",
      end: "2026-03-15",
    });
  });

  it("is unaffected by the fall DST change", () => {
    expect(getWeekBounds("2026-11-01", 1)).toEqual({
      start: "2026-10-26",
      end: "2026-11-01",
    });
    expect(getWeekBounds("2026-11-02", 1)).toEqual({
      start: "2026-11-02",
      end: "2026-11-08",
    });
  });
});

describe("calculateCurrentStreak", () => {
  it("counts consecutive days ending today", async () => {
    entries([
      { date: "2026-12-03" },
      { date: "2026-12-02" },
      { date: "2026-12-01" },
      { date: "2026-11-29" },
    ]);
    await expect(
      calculateCurrentStreak("g1", null, null, "2026-12-03")
    ).resolves.toEqual({ currentStreak: 3, longestStreak: 3 });
  });

  it("is zero when today has no entry", async () => {
    entries([{ date: "2026-12-02" }, { date: "2026-12-01" }]);
    await expect(
      calculateCurrentStreak("g1", null, null, "2026-12-03")
    ).resolves.toEqual({ currentStreak: 0, longestStreak: 2 });
  });

  it("keeps the longest streak from the past", async () => {
    entries([
      { date: "2026-12-03" },
      { date: "2026-11-10" },
      { date: "2026-11-09" },
      { date: "2026-11-08" },
      { date: "2026-11-07" },
    ]);
    await expect(
      calculateCurrentStreak("g1", null, null, "2026-12-03")
    ).resolves.toEqual({ currentStreak: 1, longestStreak: 4 });
  });

  it("only counts numeric entries that hit the target", async () => {
    entries([
      { date: "2026-12-03", value: "10000" },
      { date: "2026-12-02", value: "4000" },
      { date: "2026-12-01", value: "12000" },
    ]);
    await expect(
      calculateCurrentStreak("g1", 8000, "over", "2026-12-03")
    ).resolves.toEqual({ currentStreak: 1, longestStreak: 1 });
  });

  it("treats an under target as hit at or below it", async () => {
    entries([
      { date: "2026-12-03", value: "1800" },
      { date: "2026-12-02", value: "2000" },
      { date: "2026-12-01", value: "2400" },
    ]);
    await expect(
      calculateCurrentStreak("g1", 2000, "under", "2026-12-03")
    ).resolves.toEqual({ currentStreak: 2, longestStreak: 2 });
  });

  it("crosses a month and the fall DST change", async () => {
    entries([
      { date: "2026-11-02" },
      { date: "2026-11-01" },
      { date: "2026-10-31" },
    ]);
    await expect(
      calculateCurrentStreak("g1", null, null, "2026-11-02")
    ).resolves.toEqual({ currentStreak: 3, longestStreak: 3 });
  });

  it("crosses the spring DST change", async () => {
    entries([
      { date: "2026-03-10" },
      { date: "2026-03-09" },
      { date: "2026-03-08" },
      { date: "2026-03-07" },
    ]);
    await expect(
      calculateCurrentStreak("g1", null, null, "2026-03-10")
    ).resolves.toEqual({ currentStreak: 4, longestStreak: 4 });
  });
});

describe("getGoalChartData", () => {
  it("groups Sunday-start weeks from a Sunday", async () => {
    entries([{ date: "2026-11-29" }]);
    const data = await getGoalChartData("g1", "2026-12-03", 3, 0, null, 2);
    expect(data.days[0].date).toBe("2026-11-22");
    expect(data.weeks.map((w) => w.weekStart)).toEqual([
      "2026-11-22",
      "2026-11-29",
    ]);
    expect(data.weeks[1].daysCompleted).toBe(1);
  });

  it("starts on a Monday so the oldest week is whole", async () => {
    entries([]);
    const data = await getGoalChartData("g1", "2026-12-03", 3, 1, null, 2);
    expect(data.days[0].date).toBe("2026-11-23");
    expect(data.days.at(-1)?.date).toBe("2026-12-03");
    expect(data.weeks.map((w) => w.weekStart)).toEqual([
      "2026-11-23",
      "2026-11-30",
    ]);
  });

  it("counts the oldest week's Monday hit on a Monday", async () => {
    entries([{ date: "2026-11-23" }]);
    const data = await getGoalChartData("g1", "2026-11-30", 3, 1, null, 2);
    expect(data.weeks).toHaveLength(2);
    expect(data.weeks[0]).toMatchObject({
      weekStart: "2026-11-23",
      daysCompleted: 1,
    });
  });

  it("marks a week met when it reaches daysPerWeek", async () => {
    entries([
      { date: "2026-12-01" },
      { date: "2026-12-02" },
      { date: "2026-11-24" },
    ]);
    const data = await getGoalChartData("g1", "2026-12-03", 2, 1, null, 2);
    const byStart = Object.fromEntries(data.weeks.map((w) => [w.weekStart, w]));
    expect(byStart["2026-11-30"]).toMatchObject({
      daysCompleted: 2,
      daysTarget: 2,
      metGoal: true,
    });
    expect(byStart["2026-11-23"]).toMatchObject({
      daysCompleted: 1,
      metGoal: false,
    });
    const dec2 = data.days.find((d) => d.date === "2026-12-02");
    expect(dec2).toMatchObject({ completed: true, weekMetGoal: true });
  });

  it("doesn't count a logged value that missed the target as a hit", async () => {
    entries([
      { date: "2026-12-01", value: "4000", completed: false },
      { date: "2026-12-02", value: "9000", completed: true },
    ]);
    const data = await getGoalChartData("g1", "2026-12-03", 2, 1, 8000, 1);
    expect(data.weeks.find((w) => w.weekStart === "2026-11-30")).toMatchObject({
      daysCompleted: 1,
      metGoal: false,
    });
    expect(data.days.find((d) => d.date === "2026-12-01")).toMatchObject({
      value: 4000,
      completed: false,
    });
  });

  it("carries numeric values and the target onto days", async () => {
    entries([{ date: "2026-12-03", value: "7500" }]);
    const data = await getGoalChartData("g1", "2026-12-03", 3, 1, 8000, 1);
    expect(data.days.at(-1)).toMatchObject({ value: 7500, targetValue: 8000 });
    expect(data.days[0]).toMatchObject({ value: null, completed: false });
  });

  it("groups weeks into months by the week's Monday", async () => {
    entries([]);
    const data = await getGoalChartData("g1", "2026-12-03", 3, 1, null, 6);
    expect(data.months.map((m) => m.monthLabel)).toEqual(["10/26", "11/26"]);
  });

  it("has one entry per date across the fall DST change", async () => {
    entries([]);
    const data = await getGoalChartData("g1", "2026-11-03", 3, 1, null, 2);
    expect(data.days.map((d) => d.date)).toEqual([
      "2026-10-26",
      "2026-10-27",
      "2026-10-28",
      "2026-10-29",
      "2026-10-30",
      "2026-10-31",
      "2026-11-01",
      "2026-11-02",
      "2026-11-03",
    ]);
  });
});

describe("getCalendarData", () => {
  const goalsList = [
    {
      id: "g1",
      type: "Gym",
      isActive: true,
      createdAt: new Date("2026-11-30T12:00:00Z"),
    },
    {
      id: "g2",
      type: "Steps",
      isActive: true,
      createdAt: new Date("2026-12-02T03:00:00Z"),
    },
  ];

  it("stops counting an archived goal after the day it was archived", async () => {
    findGoals.mockResolvedValue([
      goalsList[0],
      {
        ...goalsList[1],
        createdAt: new Date("2026-11-01T12:00:00Z"),
        isActive: false,
        updatedAt: new Date("2026-12-02T12:00:00Z"),
      },
    ] as never);
    entries([]);
    const data = await getCalendarData("u1", "2026-12-02", "2026-12-03", "UTC");
    expect(data.get("2026-12-02")?.totalGoals).toBe(2);
    expect(data.get("2026-12-03")?.totalGoals).toBe(1);
  });

  it("ends an archived goal on its archive date, not a later edit", async () => {
    findGoals.mockResolvedValue([
      goalsList[0],
      {
        ...goalsList[1],
        createdAt: new Date("2026-11-01T12:00:00Z"),
        isActive: false,
        archivedAt: new Date("2026-12-02T12:00:00Z"),
        updatedAt: new Date("2026-12-10T12:00:00Z"),
      },
    ] as never);
    entries([]);
    const data = await getCalendarData("u1", "2026-12-02", "2026-12-03", "UTC");
    expect(data.get("2026-12-02")?.totalGoals).toBe(2);
    expect(data.get("2026-12-03")?.totalGoals).toBe(1);
  });

  it("skips days before any goal existed", async () => {
    findGoals.mockResolvedValue(goalsList as never);
    entries([]);
    const data = await getCalendarData("u1", "2026-11-28", "2026-12-03", "UTC");
    expect([...data.keys()]).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
    ]);
  });

  it("counts a goal from its creation day in the user's zone", async () => {
    findGoals.mockResolvedValue(goalsList as never);
    entries([]);
    const denver = await getCalendarData(
      "u1",
      "2026-12-01",
      "2026-12-01",
      "America/Denver"
    );
    expect(denver.get("2026-12-01")?.totalGoals).toBe(2);
    const utc = await getCalendarData("u1", "2026-12-01", "2026-12-01", "UTC");
    expect(utc.get("2026-12-01")?.totalGoals).toBe(1);
  });

  it("marks a day all-completed only when every goal is done", async () => {
    findGoals.mockResolvedValue(goalsList as never);
    findEntries.mockResolvedValue([
      { goalId: "g1", date: "2026-12-02", completed: true },
      { goalId: "g2", date: "2026-12-02", completed: true },
      { goalId: "g1", date: "2026-12-03", completed: true },
      { goalId: "g2", date: "2026-12-03", completed: false },
    ] as never);
    const data = await getCalendarData("u1", "2026-12-02", "2026-12-03", "UTC");
    expect(data.get("2026-12-02")).toMatchObject({
      completedGoals: 2,
      allCompleted: true,
    });
    expect(data.get("2026-12-03")).toMatchObject({
      completedGoals: 1,
      allCompleted: false,
      goals: [
        { type: "Gym", completed: true },
        { type: "Steps", completed: false },
      ],
    });
  });

  it("walks across the spring DST change one day at a time", async () => {
    entries([]);
    const g = { ...goalsList[0], createdAt: new Date("2026-03-01T12:00:00Z") };
    findGoals.mockResolvedValue([g] as never);
    const data = await getCalendarData(
      "u1",
      "2026-03-07",
      "2026-03-10",
      "America/New_York"
    );
    expect([...data.keys()]).toEqual([
      "2026-03-07",
      "2026-03-08",
      "2026-03-09",
      "2026-03-10",
    ]);
  });

  it("walks across the fall DST change one day at a time", async () => {
    entries([]);
    const g = { ...goalsList[0], createdAt: new Date("2026-10-01T12:00:00Z") };
    findGoals.mockResolvedValue([g] as never);
    const data = await getCalendarData(
      "u1",
      "2026-10-31",
      "2026-11-03",
      "America/New_York"
    );
    expect([...data.keys()]).toEqual([
      "2026-10-31",
      "2026-11-01",
      "2026-11-02",
      "2026-11-03",
    ]);
  });
});
