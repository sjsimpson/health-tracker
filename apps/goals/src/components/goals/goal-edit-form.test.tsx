// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { changesHowDaysCount, GoalEditForm } from "./goal-edit-form";

const calls: { action: string; input: unknown }[] = [];
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/actions/goals", () => ({
  updateGoal: "updateGoal",
  replaceGoal: "replaceGoal",
  deleteGoal: "deleteGoal",
}));
vi.mock("next-safe-action/hooks", () => ({
  useAction: (action: string) => ({
    execute: (input: unknown) => calls.push({ action, input }),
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
});

afterEach(cleanup);

describe("changesHowDaysCount", () => {
  it("is true for a new target, direction or days per week", () => {
    expect(changesHowDaysCount(steps, base)).toBe(false);
    expect(changesHowDaysCount(steps, { ...base, targetValue: 9000 })).toBe(
      true
    );
    expect(
      changesHowDaysCount(steps, { ...base, targetDirection: "under" })
    ).toBe(true);
    expect(changesHowDaysCount(steps, { ...base, daysPerWeek: 6 })).toBe(true);
  });

  it("is false for visibility or unit alone", () => {
    expect(changesHowDaysCount(steps, { ...base, visibility: "public" })).toBe(
      false
    );
    expect(changesHowDaysCount(steps, { ...base, unit: "km" })).toBe(false);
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
});
