import { describe, expect, it } from "vitest";

import { safeNextPath, withNext } from "./next-path";

describe("safeNextPath", () => {
  it("keeps a same-site path with its query", () => {
    expect(safeNextPath("/friends?add=u1")).toBe("/friends?add=u1");
  });

  it("falls back to /dashboard for anything that could leave the site", () => {
    for (const bad of [
      null,
      "",
      "https://evil.test",
      "//evil.test",
      "/\\evil.test",
      "javascript:alert(1)",
      "/\t/evil.test",
      "/\n/evil.test",
      "/\r/evil.test",
      "/ /evil.test",
      "/\\/evil.test",
    ]) {
      expect(safeNextPath(bad)).toBe("/dashboard");
    }
  });
});

describe("withNext", () => {
  it("carries next across the login and register links", () => {
    expect(withNext("/register", "/friends?add=u1")).toBe(
      "/register?next=%2Ffriends%3Fadd%3Du1"
    );
    expect(withNext("/register", "/dashboard")).toBe("/register");
  });
});
