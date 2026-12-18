// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createGoal } from "@/actions/goals";

import { GoalForm } from "./goal-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/actions/goals", () => ({ createGoal: vi.fn() }));
vi.mock("@repo/ui/components/select", () => ({
  Select: ({
    items,
    value,
    onValueChange,
  }: {
    items: { label: string; value: string }[];
    value: string;
    onValueChange: (value: string) => void;
  }) => (
    <select value={value} onChange={(e) => onValueChange(e.target.value)}>
      <option value="" />
      {items.map((item) => (
        <option key={item.value} value={item.value}>
          {item.label}
        </option>
      ))}
    </select>
  ),
  SelectContent: () => null,
  SelectItem: () => null,
  SelectTrigger: () => null,
  SelectValue: () => null,
}));

const toasts: string[] = [];
vi.mock("sonner", () => ({ toast: (message: string) => toasts.push(message) }));

beforeEach(() => {
  toasts.length = 0;
});

afterEach(cleanup);

const createButton = () => screen.getByRole("button", { name: "Create Goal" });

describe("GoalForm", () => {
  it("enables Create Goal once a custom goal has a name", async () => {
    render(<GoalForm />);
    expect(createButton().getAttribute("aria-disabled")).toBe("true");

    const goalSelect = screen
      .getAllByRole("combobox")
      .find((el) => el.textContent?.includes("Other..."))!;
    await act(async () => {
      fireEvent.change(goalSelect, {
        target: {
          value: [...(goalSelect as HTMLSelectElement).options].find(
            (o) => o.text === "Other..."
          )!.value,
        },
      });
    });
    expect(createButton().getAttribute("aria-disabled")).toBe("true");

    await act(async () => {
      fireEvent.change(screen.getByLabelText("Custom goal name"), {
        target: { value: "Stretching" },
      });
    });
    expect(createButton().getAttribute("aria-disabled")).toBe("false");

    await act(async () => {
      fireEvent.change(screen.getByLabelText("Custom goal name"), {
        target: { value: "   " },
      });
    });
    expect(createButton().getAttribute("aria-disabled")).toBe("true");
  });

  it.each([
    [
      { validationErrors: { type: { _errors: ["Too long"] } } },
      "Something in this goal doesn't look right. Check it and try again.",
    ],
    [
      { serverError: "boom" },
      "Couldn't create the goal. Try again in a moment.",
    ],
  ])("explains a failed create (%o)", async (result, message) => {
    vi.mocked(createGoal).mockResolvedValue(result as never);
    render(<GoalForm />);
    const goalSelect = screen
      .getAllByRole("combobox")
      .find((el) => el.textContent?.includes("Other..."))!;
    await act(async () => {
      fireEvent.change(goalSelect, {
        target: {
          value: [...(goalSelect as HTMLSelectElement).options].find(
            (o) => o.text === "Other..."
          )!.value,
        },
      });
    });
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Custom goal name"), {
        target: { value: "Stretching" },
      });
    });
    await act(async () => {
      fireEvent.click(createButton());
    });
    expect(toasts).toEqual([message]);
  });
});
