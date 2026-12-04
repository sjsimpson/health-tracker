import { describe, expect, it } from "vitest";

import { streakMilestone } from "./milestones";

describe("streakMilestone", () => {
  it("lands on 7, 30, 100 and 365", () => {
    expect([7, 30, 100, 365].map(streakMilestone)).toEqual([7, 30, 100, 365]);
  });

  it("stays quiet on every other day", () => {
    expect([0, 1, 6, 8, 29, 31, 99, 101].map(streakMilestone)).toEqual(
      Array(8).fill(null)
    );
  });
});
