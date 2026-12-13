// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { GoalForm } from "./goals/goal-form";
import { ProfileForm } from "./profile/profile-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/actions/goals", () => ({ createGoal: vi.fn() }));
vi.mock("@/actions/profile", () => ({ updateProfile: vi.fn() }));
vi.mock("sonner", () => ({ toast: vi.fn() }));

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(cleanup);

describe("form controls have names", () => {
  it("names the new-goal selects and the days slider", () => {
    render(<GoalForm />);
    expect(screen.getByRole("combobox", { name: "Goal" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Visibility" })).toBeTruthy();
    expect(screen.getByLabelText("Days per week").tagName).toBe("INPUT");
  });

  it("names the profile selects", () => {
    render(
      <ProfileForm
        userName="Sam"
        profile={{
          displayName: "Sam",
          bio: null,
          timezone: "America/New_York",
          weightUnit: "lbs",
          weekStartsOn: 1,
          goalWeight: null,
          weightVisibility: "private",
        }}
      />
    );
    for (const name of [
      "Weight Unit",
      "Week Starts On",
      "Weight for friends",
    ]) {
      expect(screen.getByRole("combobox", { name })).toBeTruthy();
    }
  });
});
