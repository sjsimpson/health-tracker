// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TodayCard, type TodayGoal } from "./today-card";

const toasts: { message: string; undo?: () => void; id: number }[] = [];
const dismissed: (string | number)[] = [];
vi.mock("sonner", () => ({
  toast: Object.assign(
    (message: string, opts?: { action?: { onClick: () => void } }) => {
      const id = toasts.length + 1;
      toasts.push({ message, undo: opts?.action?.onClick, id });
      return id;
    },
    { dismiss: (id: string | number) => dismissed.push(id) }
  ),
}));

const checkIn = vi.fn();
const undoCheckIn = vi.fn();
vi.mock("@/actions/goals", () => ({
  checkIn: (input: unknown) => checkIn(input),
  undoCheckIn: (input: unknown) => undoCheckIn(input),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: React.ComponentProps<"a">) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

function goal(overrides: Partial<TodayGoal>): TodayGoal {
  return {
    id: "g",
    type: "Gym",
    targetValue: null,
    targetDirection: null,
    unit: null,
    daysPerWeek: 3,
    todayValue: null,
    isCheckedToday: false,
    weekCompletedDays: 0,
    ...overrides,
  };
}

const gym = goal({ id: "gym", type: "Gym" });
const water = goal({ id: "water", type: "Water" });
const steps = goal({
  id: "steps",
  type: "Steps",
  targetValue: "10000",
  targetDirection: "over",
  unit: "steps",
});

function show(goals: TodayGoal[]) {
  const view = render(
    <TodayCard goals={goals} today="2026-12-13" perfectStreak={0} />
  );
  return (next: TodayGoal[]) =>
    view.rerender(
      <TodayCard goals={next} today="2026-12-13" perfectStreak={0} />
    );
}

async function click(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

beforeEach(() => {
  toasts.length = 0;
  dismissed.length = 0;
  checkIn.mockReset().mockResolvedValue({ data: { success: true } });
  undoCheckIn.mockReset().mockResolvedValue({ data: { success: true } });
});

afterEach(cleanup);

describe("TodayCard", () => {
  it("checks a goal and its Undo sets it back to unchecked", async () => {
    show([gym, water]);
    await click("Check Gym");
    expect(checkIn).toHaveBeenLastCalledWith({
      goalId: "gym",
      date: "2026-12-13",
      checked: true,
    });
    expect(toasts.at(-1)?.message).toBe("Gym checked.");

    await act(async () => toasts.at(-1)?.undo?.());
    expect(checkIn).toHaveBeenLastCalledWith({
      goalId: "gym",
      date: "2026-12-13",
      checked: false,
    });
  });

  it("calls it a perfect day when the last box goes", async () => {
    show([{ ...gym, isCheckedToday: true }, water]);
    await click("Check Water");
    expect(toasts.at(-1)?.message).toBe("Perfect day. Every box checked.");
  });

  it("swaps the success toast for an error when the save fails", async () => {
    checkIn.mockResolvedValue(undefined);
    show([gym]);
    await click("Check Gym");
    expect(dismissed).toEqual([1]);
    expect(toasts.at(-1)?.message).toBe(
      "Couldn't save Gym. Try again in a moment."
    );
  });

  it("shows the error instead of crashing when the request fails", async () => {
    checkIn.mockRejectedValue(new TypeError("Failed to fetch"));
    show([gym]);
    await click("Check Gym");
    expect(dismissed).toEqual([1]);
    expect(toasts.at(-1)?.message).toBe(
      "Couldn't save Gym. Try again in a moment."
    );
  });

  it("restores the exact value when a clear is undone", async () => {
    const serverSays = show([{ ...steps, todayValue: 6000 }]);
    await click("Clear Steps");
    serverSays([steps]);
    expect(undoCheckIn).toHaveBeenCalledWith({
      goalId: "steps",
      date: "2026-12-13",
    });
    expect(toasts.at(-1)?.message).toBe("Steps cleared.");

    await act(async () => toasts.at(-1)?.undo?.());
    expect(checkIn).toHaveBeenLastCalledWith({
      goalId: "steps",
      date: "2026-12-13",
      value: 6000,
    });
  });

  it("ignores a stale Undo once the value changed again", async () => {
    const serverSays = show([steps]);
    await click("Add Steps");
    const input = screen.getByRole("spinbutton", { name: "Steps today" });
    await act(async () => {
      fireEvent.change(input, { target: { value: "4000" } });
      fireEvent.submit(input.closest("form")!);
    });
    const loggedUndo = toasts.at(-1)?.undo;
    expect(toasts.at(-1)?.message).toBe("Steps logged.");
    serverSays([{ ...steps, todayValue: 4000 }]);

    await click("Clear Steps");
    serverSays([steps]);
    undoCheckIn.mockClear();
    checkIn.mockClear();
    await act(async () => loggedUndo?.());
    expect(undoCheckIn).not.toHaveBeenCalled();
    expect(checkIn).not.toHaveBeenCalled();
  });

  it("keeps the row order put while the save is in flight", async () => {
    checkIn.mockReturnValue(new Promise(() => {}));
    show([gym, water]);
    await click("Check Gym");
    expect(screen.getByRole("button", { name: "Uncheck Gym" })).toBeTruthy();
    const rows = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(rows[0]).toContain("Gym");
  });

  it("stamps a check that takes the streak to a milestone", async () => {
    checkIn.mockResolvedValue({ data: { completed: true, currentStreak: 7 } });
    show([gym]);
    await click("Check Gym");
    expect(screen.getByRole("status").textContent).toBe("7-day Gym streak");
    await click("7-day Gym streak. Dismiss");
    expect(screen.queryByRole("button", { name: /streak/ })).toBeNull();
  });

  it("doesn't stamp an ordinary day or a missed value", async () => {
    checkIn.mockResolvedValue({ data: { completed: true, currentStreak: 6 } });
    show([gym, steps]);
    await click("Check Gym");
    expect(screen.queryByRole("button", { name: /streak/ })).toBeNull();

    checkIn.mockResolvedValue({ data: { completed: false, currentStreak: 7 } });
    await click("Add Steps");
    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "400" },
    });
    await act(async () => {
      fireEvent.submit(screen.getByRole("spinbutton").closest("form")!);
    });
    expect(screen.queryByRole("button", { name: /streak/ })).toBeNull();
  });

  it("takes the stamp down when the check is undone", async () => {
    checkIn.mockResolvedValue({ data: { completed: true, currentStreak: 7 } });
    show([gym]);
    await click("Check Gym");
    checkIn.mockResolvedValue({ data: { completed: false, currentStreak: 0 } });
    await act(async () => toasts.at(-1)?.undo?.());
    expect(screen.queryByRole("button", { name: /streak/ })).toBeNull();
  });
});
