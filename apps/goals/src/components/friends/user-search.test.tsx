// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { UserSearch } from "./user-search";

const toasts: string[] = [];
let failing = false;
vi.mock("sonner", () => ({ toast: (message: string) => toasts.push(message) }));
vi.mock("@/actions/friends", () => ({
  searchUsers: "search",
  sendFriendRequest: "send",
}));
vi.mock("next-safe-action/hooks", async () => {
  const { useState } = await import("react");
  type Opts = {
    onSuccess?: (args: { input: unknown }) => void;
    onError?: (args: { input: unknown }) => void;
  };
  return {
    useAction: (action: string, opts: Opts = {}) => {
      const [result, setResult] = useState<unknown>(undefined);
      return {
        result,
        isPending: false,
        execute: (input: unknown) => {
          if (action === "search")
            return setResult({
              data: { users: [{ id: "alex", name: "Alex" }] },
            });
          if (failing) opts.onError?.({ input });
          else opts.onSuccess?.({ input });
        },
      };
    },
  };
});

beforeEach(() => {
  toasts.length = 0;
  failing = false;
});

afterEach(cleanup);

async function searchThenAdd() {
  render(<UserSearch />);
  fireEvent.change(screen.getByLabelText("Search by name or email"), {
    target: { value: "al" },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
  });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
  });
}

describe("UserSearch", () => {
  it("marks the person as requested once the request is sent", async () => {
    await searchThenAdd();
    const button = screen.getByRole("button", { name: "Requested" });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(toasts).toEqual([]);
  });

  it("names the person when the request fails", async () => {
    failing = true;
    await searchThenAdd();
    expect(toasts).toEqual([
      "Couldn't send Alex a request. Try again in a moment.",
    ]);
    expect(screen.getByRole("button", { name: "Add" })).toBeTruthy();
  });
});
