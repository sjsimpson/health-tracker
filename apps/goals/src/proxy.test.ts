import { NextRequest } from "next/server";

import { describe, expect, it } from "vitest";

import { config, proxy } from "./proxy";

const request = (path: string, cookie?: string) =>
  new NextRequest(`http://app.test${path}`, {
    headers: cookie ? { cookie } : {},
  });

describe("proxy", () => {
  it("sends a signed-out visitor to login with the page they wanted", () => {
    const response = proxy(request("/friends?add=u1"));
    expect(response.headers.get("location")).toBe(
      "http://app.test/login?next=%2Ffriends%3Fadd%3Du1"
    );
  });

  it("lets a visitor with a session cookie through", () => {
    const response = proxy(
      request("/friends?add=u1", "better-auth.session_token=abc")
    );
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("covers the invite link's page", () => {
    expect(config.matcher).toContain("/friends/:path*");
  });
});
