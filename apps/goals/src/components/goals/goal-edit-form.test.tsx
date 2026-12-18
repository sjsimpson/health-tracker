// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GoalEditForm, needsHistoryChoice } from "./goal-edit-form";

const calls: { action: string; input: unknown }[] = [];
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/actions/goals", () => ({
  updateGoal: "updateGoal",
  replaceGoal: "replaceGoal",
  deleteGoal: "deleteGoal",
}));
const toasts: string[] = [];
let failing: false | "server" | "invalid" = false;
vi.mock("sonner", () => ({ toast: (message: string) => toasts.push(message) }));
vi.mock("next-safe-action/hooks", () => ({
  useAction: (
    action: string,
    opts: { onError?: (args: { error: object }) => void } = {}
  ) => ({
    execute: (input: unknown) => {
      calls.push({ action, input });
      if (failing)
        opts.onError?.({
          error:
            failing === "invalid"
              ? { validationErrors: { targetValue: { _errors: ["bad"] } } }
              : { serverError: "boom" },
        });
    },
    isPending: false,
  }),
}));

const steps = {
  id: "g1",
  type: "Steps",
  targetValue: "8000",
  targetDirection: "over",
  unit: "steps",
  daysPerWeek: 5,
  visibility: "private" as const,
};

const base = {
  goalId: "g1",
  targetValue: 8000,
  targetDirection: "over" as const,
  unit: "steps",
  daysPerWeek: 5,
  visibility: "private" as const,
};

async function tap(name: RegExp) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

async function setTarget(value: string) {
  fireEvent.change(screen.getByDisplayValue("8000"), { target: { value } });
  await tap(/^save$/i);
}

beforeEach(() => {
  calls.length = 0;
  toasts.length = 0;
  failing = false;
});

afterEach(cleanup);

describe("needsHistoryChoice", () => {
  it("is true for a new target, direction or days per week", () => {
    expect(needsHistoryChoice(steps, base)).toBe(false);
    expect(needsHistoryChoice(steps, { ...base, targetValue: 9000 })).toBe(
      true
    );
    expect(
      needsHistoryChoice(steps, { ...base, targetDirection: "under" })
    ).toBe(true);
    expect(needsHistoryChoice(steps, { ...base, daysPerWeek: 6 })).toBe(true);
  });

  it("is false for visibility or unit alone", () => {
    expect(needsHistoryChoice(steps, { ...base, visibility: "public" })).toBe(
      false
    );
    expect(needsHistoryChoice(steps, { ...base, unit: "km" })).toBe(false);
  });
});

describe("GoalEditForm", () => {
  it("saves a visibility-only change without asking", async () => {
    render(<GoalEditForm goal={steps} onClose={() => {}} />);
    await tap(/^save$/i);
    expect(calls).toEqual([{ action: "updateGoal", input: base }]);
  });

  it("asks before changing the target, then updates this goal", async () => {
    render(<GoalEditForm goal={steps} onClose={() => {}} />);
    await setTarget("10000");
    expect(calls).toHaveLength(0);
    await tap(/update this goal/i);
    expect(calls).toEqual([
      { action: "updateGoal", input: { ...base, targetValue: 10000 } },
    ]);
  });

  it("starts a new goal when asked to", async () => {
    render(<GoalEditForm goal={steps} onClose={() => {}} />);
    await setTarget("10000");
    await tap(/start a new goal/i);
    expect(calls).toEqual([
      { action: "replaceGoal", input: { ...base, targetValue: 10000 } },
    ]);
  });

  it("goes back to the form without saving", async () => {
    render(<GoalEditForm goal={steps} onClose={() => {}} />);
    await setTarget("10000");
    await tap(/^back$/i);
    expect(calls).toHaveLength(0);
    expect(screen.getByDisplayValue("10000")).toBeTruthy();
  });

  it("says so when a save fails", async () => {
    failing = "server";
    render(<GoalEditForm goal={steps} onClose={() => {}} />);
    await tap(/^save$/i);
    expect(toasts).toEqual([
      "Couldn't save your changes. Try again in a moment.",
    ]);
  });

  it("asks to check the goal when the server rejects a save", async () => {
    failing = "invalid";
    render(<GoalEditForm goal={steps} onClose={() => {}} />);
    await tap(/^save$/i);
    expect(toasts).toEqual([
      "Something in this goal doesn't look right. Check it and try again.",
    ]);
  });

  it("says so when a delete fails", async () => {
    failing = "server";
    render(<GoalEditForm goal={steps} onClose={() => {}} />);
    await tap(/delete goal/i);
    expect(toasts).toEqual([
      "Couldn't delete the goal. Try again in a moment.",
    ]);
  });

  it("says so when the goal was already replaced elsewhere", async () => {
    failing = "server";
    render(<GoalEditForm goal={steps} onClose={() => {}} />);
    await setTarget("10000");
    await tap(/start a new goal/i);
    expect(toasts).toEqual([
      "Couldn't start a new goal. It may have changed in another tab.",
    ]);
  });
});
