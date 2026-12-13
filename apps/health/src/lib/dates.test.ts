import { describe, expect, it } from "vitest";

import { formatDateLine, todayInTimeZone } from "./dates";

describe("todayInTimeZone", () => {
  const lateEveningInDenver = new Date("2026-12-02T05:30:00Z");

  it("returns the date in the given zone, not UTC", () => {
    expect(todayInTimeZone("America/Denver", lateEveningInDenver)).toBe(
      "2026-12-01"
    );
    expect(todayInTimeZone("UTC", lateEveningInDenver)).toBe("2026-12-02");
  });

  it("is ahead of UTC east of Greenwich", () => {
    expect(
      todayInTimeZone("Asia/Tokyo", new Date("2026-12-01T16:00:00Z"))
    ).toBe("2026-12-02");
  });

  it("falls back to UTC for a missing zone", () => {
    expect(todayInTimeZone(null, lateEveningInDenver)).toBe("2026-12-02");
    expect(todayInTimeZone(undefined, lateEveningInDenver)).toBe("2026-12-02");
    expect(todayInTimeZone("", lateEveningInDenver)).toBe("2026-12-02");
  });

  it("falls back to UTC for an invalid zone", () => {
    expect(todayInTimeZone("Not/AZone", lateEveningInDenver)).toBe(
      "2026-12-02"
    );
  });

  it("formats as yyyy-MM-dd", () => {
    expect(todayInTimeZone("UTC", new Date("2026-01-05T00:00:00Z"))).toBe(
      "2026-01-05"
    );
  });
});

describe("formatDateLine", () => {
  it("reads like a planner header", () => {
    expect(formatDateLine("2026-12-01")).toBe("TUE 01 DEC · WK 49");
  });

  it("uses the ISO week across the year boundary", () => {
    expect(formatDateLine("2027-01-01")).toBe("FRI 01 JAN · WK 53");
    expect(formatDateLine("2027-01-04")).toBe("MON 04 JAN · WK 1");
  });
});
