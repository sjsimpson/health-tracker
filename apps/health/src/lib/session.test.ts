import { beforeEach, describe, expect, it, vi } from "vitest";

const getSession = vi.fn();
const redirect = vi.fn(() => {
  throw new Error("NEXT_REDIRECT");
});

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@repo/auth", () => ({ auth: { api: { getSession } } }));

const { requireSession } = await import("./session");

beforeEach(() => {
  getSession.mockReset();
  redirect.mockClear();
});

describe("requireSession", () => {
  it("returns the session when there is one", async () => {
    const session = { user: { id: "u1" } };
    getSession.mockResolvedValue(session);
    await expect(requireSession()).resolves.toBe(session);
    expect(redirect).not.toHaveBeenCalled();
  });

  it("sends an expired or missing session to /login", async () => {
    getSession.mockResolvedValue(null);
    await expect(requireSession()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/login");
  });
});
