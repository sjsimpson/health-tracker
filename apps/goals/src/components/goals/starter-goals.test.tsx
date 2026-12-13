// @vitest-environment jsdom
import { createGoalSchema } from "@/types";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { StarterGoals } from "./starter-goals";

const toasts: string[] = [];
vi.mock("sonner", () => ({ toast: (message: string) => toasts.push(message) }));

const createGoal = vi.fn();
vi.mock("@/actions/goals", () => ({
  createGoal: (input: unknown) => createGoal(input),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: React.ComponentProps<"a">) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

async function tap(name: RegExp) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

beforeEach(() => {
  toasts.length = 0;
  createGoal.mockReset().mockResolvedValue({ data: { id: "new" } });
});

afterEach(cleanup);

describe("StarterGoals", () => {
  it("sends a valid private goal for every starter", async () => {
    render(<StarterGoals userId="u1" />);
    for (const name of [/^Water/, /^Steps/, /^Gym/, /^Reading/]) {
      await tap(name);
    }
    expect(createGoal).toHaveBeenCalledTimes(4);
    for (const [input] of createGoal.mock.calls) {
      expect(input).toMatchObject({ visibility: "private" });
      expect(createGoalSchema.safeParse(input).success).toBe(true);
    }
    expect(createGoal.mock.calls[1][0]).toMatchObject({
      type: "Steps",
      targetValue: 8000,
      targetDirection: "over",
      daysPerWeek: 5,
    });
  });

  it("says so when the goal is added", async () => {
    render(<StarterGoals userId="u1" />);
    await tap(/^Gym/);
    expect(toasts).toEqual(["Gym added. Check it off today."]);
  });

  it("says so when the save fails", async () => {
    createGoal.mockResolvedValue({ validationErrors: {} });
    render(<StarterGoals userId="u1" />);
    await tap(/^Gym/);
    expect(toasts).toEqual(["Couldn't add Gym. Try again in a moment."]);
  });

  it("copies an invite link with your id", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    render(<StarterGoals userId="u1" />);
    await tap(/copy invite link/i);
    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/friends?add=u1`
    );
    expect(toasts).toEqual(["Invite link copied. Send it to a friend."]);
  });
});
