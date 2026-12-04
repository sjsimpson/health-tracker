import { describe, expect, it } from "vitest";

import { weightTrend } from "./weight-trend";

const today = "2026-12-14";

describe("weightTrend", () => {
  it("compares this week's average to last week's", () => {
    expect(
      weightTrend(
        [
          { date: "2026-12-13", weight: 189 },
          { date: "2026-12-10", weight: 189.4 },
          { date: "2026-12-06", weight: 191 },
          { date: "2026-12-03", weight: 191.2 },
        ],
        today
      )
    ).toBe("down");
  });

  it("calls small changes steady", () => {
    expect(
      weightTrend(
        [
          { date: "2026-12-14", weight: 190.2 },
          { date: "2026-12-05", weight: 190 },
        ],
        today
      )
    ).toBe("steady");
  });

  it("says nothing without a weigh-in in both weeks", () => {
    expect(weightTrend([{ date: "2026-12-14", weight: 190 }], today)).toBe(
      null
    );
    expect(weightTrend([{ date: "2026-11-20", weight: 190 }], today)).toBe(
      null
    );
  });

  it("goes up when the recent average is higher", () => {
    expect(
      weightTrend(
        [
          { date: "2026-12-12", weight: 192 },
          { date: "2026-12-04", weight: 190 },
        ],
        today
      )
    ).toBe("up");
  });
});
