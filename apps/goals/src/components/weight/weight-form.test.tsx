// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { logWeight } from "@/actions/weight";

import { WeightForm } from "./weight-form";

const toasts: string[] = [];
vi.mock("sonner", () => ({ toast: (message: string) => toasts.push(message) }));
vi.mock("@/actions/weight", () => ({ logWeight: vi.fn() }));

beforeEach(() => {
  toasts.length = 0;
});

afterEach(cleanup);

async function logWeightOf(value: string) {
  render(<WeightForm date="2026-12-18" />);
  fireEvent.change(screen.getByLabelText("Weight (lbs)"), {
    target: { value },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Log weight" }));
  });
}

describe("WeightForm", () => {
  it("says to check the value when the server rejects it", async () => {
    vi.mocked(logWeight).mockResolvedValue({
      validationErrors: { weight: { _errors: ["Too small"] } },
    } as never);
    await logWeightOf("1800");
    expect(toasts).toEqual([
      "That weight doesn't look right. Check it and try again.",
    ]);
  });

  it("says to try again when the save fails", async () => {
    vi.mocked(logWeight).mockResolvedValue({ serverError: "boom" } as never);
    await logWeightOf("180");
    expect(toasts).toEqual([
      "Couldn't save your weight. Try again in a moment.",
    ]);
  });

  it("keeps focus on the button while it saves", async () => {
    vi.mocked(logWeight).mockReturnValue(new Promise(() => {}));
    render(<WeightForm date="2026-12-18" />);
    fireEvent.change(screen.getByLabelText("Weight (lbs)"), {
      target: { value: "180" },
    });
    const button = screen.getByRole("button", { name: "Log weight" });
    button.focus();
    await act(async () => {
      fireEvent.click(button);
    });
    const saving = screen.getByRole("button", { name: "Saving..." });
    expect(saving.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(saving);
  });

  it("shows nothing when the save works", async () => {
    vi.mocked(logWeight).mockResolvedValue({ data: {} } as never);
    await logWeightOf("180");
    expect(toasts).toEqual([]);
    expect(screen.getByRole("button", { name: "Saved!" })).toBeTruthy();
  });
});
