// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ToggleChip } from "./today-chip";

const checkIn = vi.fn<(input: unknown) => Promise<never>>(
  () => new Promise(() => {})
);
vi.mock("sonner", () => ({ toast: vi.fn() }));

vi.mock("@/actions/goals", () => ({
  checkIn: (input: unknown) => checkIn(input),
}));

afterEach(() => {
  cleanup();
  checkIn.mockClear();
});

describe("ToggleChip", () => {
  it.each([
    [false, true],
    [true, false],
  ])("checked=%s sends checked=%s", async (isChecked, next) => {
    render(
      <ToggleChip
        goalId="g1"
        date="2026-12-16"
        name="Gym"
        color="#8b4fd6"
        isChecked={isChecked}
      />
    );
    const chip = screen.getByRole("button", { name: /Gym/ });
    expect(chip.getAttribute("aria-pressed")).toBe(String(isChecked));

    await act(async () => fireEvent.click(chip));

    expect(checkIn).toHaveBeenCalledWith({
      goalId: "g1",
      date: "2026-12-16",
      checked: next,
    });
  });
});
