import { describe, expect, it } from "vitest";

import {
  calendarWeeks,
  cellFor,
  dayShares,
  goalChains,
  monthDays,
  monthFromParam,
  monthGrid,
  perfectDays,
  toMonthGoal,
} from "./month";

const gym = {
  id: "gym",
  type: "Gym",
  createdOn: "2026-11-09",
  archivedOn: null,
};

describe("monthDays", () => {
  it("lists every day of the month", () => {
    expect(monthDays("2026-02")).toHaveLength(28);
    expect(monthDays("2028-02")).toHaveLength(29);
    expect(monthDays("2026-12").at(-1)).toBe("2026-12-31");
  });
});

describe("cellFor", () => {
  const today = "2026-12-04";

  it("is blank before the goal started and marks the start day", () => {
    expect(cellFor(gym, "2026-11-08", today, undefined).state).toBe("none");
    expect(cellFor(gym, "2026-11-09", today, undefined).state).toBe("start");
  });

  it("shows a check-in on the start day instead of the marker", () => {
    expect(cellFor(gym, "2026-11-09", today, true).state).toBe("on");
  });

  it("fills done days and tints partial ones", () => {
    expect(cellFor(gym, "2026-11-20", today, true).state).toBe("on");
    expect(cellFor(gym, "2026-11-20", today, false).state).toBe("half");
    expect(cellFor(gym, "2026-11-20", today, undefined).state).toBe("empty");
  });

  it("outlines today and dashes the future", () => {
    expect(cellFor(gym, today, today, undefined)).toEqual({
      state: "empty",
      today: true,
    });
    expect(cellFor(gym, today, today, true)).toEqual({
      state: "on",
      today: true,
    });
    expect(cellFor(gym, "2026-12-05", today, undefined).state).toBe("future");
  });

  it("marks the archive day and blanks after it", () => {
    const archived = { ...gym, archivedOn: "2026-11-20" };
    expect(cellFor(archived, "2026-11-20", today, undefined).state).toBe("end");
    expect(cellFor(archived, "2026-11-21", today, undefined).state).toBe(
      "none"
    );
  });
});

describe("monthGrid", () => {
  it("leaves out goals that start after or end before the month", () => {
    const later = {
      ...gym,
      id: "later",
      type: "Water",
      createdOn: "2026-12-10",
    };
    const gone = {
      ...gym,
      id: "gone",
      type: "Steps",
      archivedOn: "2026-10-30",
    };
    const grid = monthGrid([gym, later, gone], [], "2026-11", "2026-12-04");
    expect(grid.rows.map((r) => r.goal.id)).toEqual(["gym"]);
  });

  it("counts perfect days only before today, across all goals that count", () => {
    const water = { ...gym, id: "water", type: "Water" };
    const entries = [
      { goalId: "gym", date: "2026-12-01", completed: true },
      { goalId: "water", date: "2026-12-01", completed: true },
      { goalId: "gym", date: "2026-12-02", completed: true },
      { goalId: "gym", date: "2026-12-04", completed: true },
      { goalId: "water", date: "2026-12-04", completed: true },
    ];
    const grid = monthGrid([gym, water], entries, "2026-12", "2026-12-04");
    expect(perfectDays(grid, "2026-12-04")).toBe(1);
    expect(dayShares(grid).slice(0, 3)).toEqual([1, 0.5, 0]);
  });
});

describe("goalChains", () => {
  const old = {
    ...gym,
    id: "old",
    createdOn: "2026-11-01",
    archivedOn: "2026-11-15",
  };
  const next = { ...gym, id: "next", type: "gym", createdOn: "2026-11-15" };

  it("joins a goal and the same-type goal that replaced it into one row", () => {
    const [chain, ...rest] = goalChains([next, old]);
    expect(rest).toHaveLength(0);
    expect(chain.members.map((m) => m.id)).toEqual(["old", "next"]);
    expect(chain.goal).toMatchObject({
      id: "next",
      createdOn: "2026-11-01",
      archivedOn: null,
    });
  });

  it("keeps a goal re-created after a gap in its own row", () => {
    const later = { ...next, createdOn: "2026-11-20" };
    expect(goalChains([old, later])).toHaveLength(2);
  });

  it("keeps goals that overlap, or differ in type, apart", () => {
    const overlapping = { ...gym, id: "both", createdOn: "2026-11-10" };
    expect(goalChains([old, overlapping])).toHaveLength(2);
    expect(goalChains([old, { ...next, type: "Water" }])).toHaveLength(2);
  });

  it("counts each day against the goal that was active that day", () => {
    const entries = [
      { goalId: "old", date: "2026-11-14", completed: true },
      { goalId: "next", date: "2026-11-14", completed: false },
      { goalId: "old", date: "2026-11-15", completed: true },
      { goalId: "next", date: "2026-11-15", completed: false },
      { goalId: "next", date: "2026-11-16", completed: true },
    ];
    const grid = monthGrid([old, next], entries, "2026-11", "2026-11-20");
    expect(grid.rows).toHaveLength(1);
    const state = (day: string) =>
      grid.rows[0].cells[grid.days.indexOf(day)].state;
    expect(state("2026-11-14")).toBe("on");
    expect(state("2026-11-15")).toBe("half");
    expect(state("2026-11-16")).toBe("on");
    expect(state("2026-11-17")).toBe("empty");
  });
});

describe("monthFromParam", () => {
  const today = "2026-12-04";

  it("takes a past month as given", () => {
    expect(monthFromParam("2026-10", today)).toBe("2026-10");
  });

  it("falls back to this month for anything else", () => {
    for (const bad of [
      undefined,
      "",
      "garbage",
      "2026-13",
      "2026-00",
      "2026-1",
      "2027-01",
      "0000-01",
    ]) {
      expect(monthFromParam(bad, today)).toBe("2026-12");
    }
  });
});

describe("toMonthGoal", () => {
  const goal = {
    id: "g",
    type: "Gym",
    createdAt: new Date("2026-11-10T03:00:00Z"),
    updatedAt: new Date("2026-11-20T03:00:00Z"),
    archivedAt: null,
  };

  it("ends an archived goal on its archive date, not a later edit", () => {
    expect(
      toMonthGoal(
        {
          ...goal,
          isActive: false,
          archivedAt: new Date("2026-11-15T18:00:00Z"),
          updatedAt: new Date("2026-11-25T18:00:00Z"),
        },
        "UTC"
      ).archivedOn
    ).toBe("2026-11-15");
  });

  it("falls back to the last update for goals archived before archived_at", () => {
    expect(
      toMonthGoal({ ...goal, isActive: false }, "America/Los_Angeles")
    ).toMatchObject({ createdOn: "2026-11-09", archivedOn: "2026-11-19" });
  });

  it("gives an active goal no end", () => {
    expect(toMonthGoal({ ...goal, isActive: true }, "UTC")).toMatchObject({
      createdOn: "2026-11-10",
      archivedOn: null,
    });
  });
});

describe("dayShares", () => {
  const cells = (states: string[]) =>
    ({
      days: ["2026-12-01"],
      rows: states.map((state) => ({ cells: [{ state, today: false }] })),
    }) as unknown as Parameters<typeof dayShares>[0];

  it("counts done over on, half and missed, leaving out none and future", () => {
    expect(dayShares(cells(["on", "half", "none", "future"]))).toEqual([0.5]);
  });

  it("is zero when no goal counts that day", () => {
    expect(dayShares(cells(["none", "future"]))).toEqual([0]);
  });
});

describe("calendarWeeks", () => {
  it("starts each row on Sunday when the week does", () => {
    const weeks = calendarWeeks("2026-12", 0);
    expect(weeks[0][0]).toBe("2026-11-29");
    expect(weeks.at(-1)!.at(-1)).toBe("2027-01-02");
  });

  it("fills the first and last week from the months around it", () => {
    const weeks = calendarWeeks("2026-12", 1);
    expect(weeks[0][0]).toBe("2026-11-30");
    expect(weeks.at(-1)!.at(-1)).toBe("2027-01-03");
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });

  it("needs no filler when the month starts on a Monday", () => {
    expect(calendarWeeks("2027-02", 1)[0][0]).toBe("2027-02-01");
  });

  it("covers a month that spans six weeks", () => {
    expect(calendarWeeks("2026-08", 1)).toHaveLength(6);
  });
});
