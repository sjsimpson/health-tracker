// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { updateProfile } from "@/actions/profile";

import { ProfileForm } from "./profile-form";

const toasts: string[] = [];
vi.mock("sonner", () => ({ toast: (message: string) => toasts.push(message) }));
vi.mock("@/actions/profile", () => ({ updateProfile: vi.fn() }));

beforeEach(() => {
  toasts.length = 0;
});

afterEach(cleanup);

async function save() {
  render(<ProfileForm profile={null} userName="Alex" />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Save Profile" }));
  });
}

describe("ProfileForm", () => {
  it.each([
    [
      { validationErrors: { bio: { _errors: ["Too long"] } } },
      "Something in your profile doesn't look right. Check it and try again.",
    ],
    [
      { serverError: "boom" },
      "Couldn't save your profile. Try again in a moment.",
    ],
  ])("explains a failed save (%o)", async (result, message) => {
    vi.mocked(updateProfile).mockResolvedValue(result as never);
    await save();
    expect(toasts).toEqual([message]);
  });

  it("shows nothing when the save works", async () => {
    vi.mocked(updateProfile).mockResolvedValue({ data: {} } as never);
    await save();
    expect(toasts).toEqual([]);
  });
});
