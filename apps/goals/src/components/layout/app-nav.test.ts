import { describe, expect, it } from "vitest";

import { activeTabHref } from "./app-nav";

describe("activeTabHref", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/goals", "/goals"],
    ["/goals/new", "/goals"],
    ["/goals/abc-123", "/goals"],
    ["/friends/u2", "/friends"],
    ["/profile", "/profile"],
    ["/weight", "/profile"],
    ["/settings", "/profile"],
  ])("puts %s under %s", (pathname, tab) => {
    expect(activeTabHref(pathname)).toBe(tab);
  });

  it("doesn't match a route that only shares a prefix", () => {
    expect(activeTabHref("/goalsfoo")).toBeUndefined();
    expect(activeTabHref("/")).toBeUndefined();
  });
});
