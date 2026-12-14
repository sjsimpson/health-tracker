// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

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

afterEach(cleanup);

const createButton = () =>
  screen.getByRole("button", { name: "Create Goal" }) as HTMLButtonElement;

describe("GoalForm", () => {
  it("enables Create Goal once a custom goal has a name", async () => {
    render(<GoalForm />);
    expect(createButton().disabled).toBe(true);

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
    expect(createButton().disabled).toBe(true);

    await act(async () => {
      fireEvent.change(screen.getByLabelText("Custom goal name"), {
        target: { value: "Stretching" },
      });
    });
    expect(createButton().disabled).toBe(false);

    await act(async () => {
      fireEvent.change(screen.getByLabelText("Custom goal name"), {
        target: { value: "   " },
      });
    });
    expect(createButton().disabled).toBe(true);
  });
});
