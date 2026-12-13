import { describe, expect, it } from "vitest";

import { timeZoneFromCookie } from "./time-zone";

describe("timeZoneFromCookie", () => {
  it("reads the tz cookie among others", () => {
    expect(
      timeZoneFromCookie("a=1; tz=America%2FDenver; better-auth.session=x")
    ).toBe("America/Denver");
  });

  it("ignores a missing, empty or unknown zone", () => {
    expect(timeZoneFromCookie(null)).toBeNull();
    expect(timeZoneFromCookie("a=1")).toBeNull();
    expect(timeZoneFromCookie("tz=")).toBeNull();
    expect(timeZoneFromCookie("tz=Mars%2FOlympus")).toBeNull();
    expect(timeZoneFromCookie("tz=%E0%A4%A")).toBeNull();
  });

  it("doesn't match a cookie that only ends in tz", () => {
    expect(timeZoneFromCookie("xtz=UTC")).toBeNull();
  });
});
