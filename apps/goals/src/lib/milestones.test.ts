import { describe, expect, it } from "vitest";

import { isStreakMilestone } from "./milestones";

describe("isStreakMilestone", () => {
  it("lands on 7, 30, 100 and 365", () => {
    expect([7, 30, 100, 365].every(isStreakMilestone)).toBe(true);
  });

  it("stays quiet on every other day", () => {
    expect([0, 1, 6, 8, 29, 31, 99, 101].some(isStreakMilestone)).toBe(false);
  });
});
