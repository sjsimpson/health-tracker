// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { InviteCard } from "./invite-card";

const sent: unknown[] = [];
const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/actions/friends", () => ({ sendFriendRequest: "send" }));
const toasts: string[] = [];
let failing = false;
vi.mock("sonner", () => ({ toast: (message: string) => toasts.push(message) }));
vi.mock("next-safe-action/hooks", () => ({
  useAction: (
    _: unknown,
    opts: { onSuccess: () => void; onError: () => void }
  ) => ({
    execute: (input: unknown) => {
      sent.push(input);
      if (failing) opts.onError();
      else opts.onSuccess();
    },
    isPending: false,
  }),
}));

beforeEach(() => {
  sent.length = 0;
  toasts.length = 0;
  failing = false;
  replace.mockReset();
});

afterEach(cleanup);

describe("InviteCard", () => {
  it("adds the inviter and clears the link", async () => {
    render(
      <InviteCard inviter={{ id: "alex", name: "Alex", status: "none" }} />
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Add Alex" }));
    });
    expect(sent).toEqual([{ addresseeId: "alex" }]);
    expect(replace).toHaveBeenCalledWith("/friends");
  });

  it("says so and stays put when the request fails", async () => {
    failing = true;
    render(
      <InviteCard inviter={{ id: "alex", name: "Alex", status: "none" }} />
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Add Alex" }));
    });
    expect(toasts).toEqual([
      "Couldn't send Alex a request. Try again in a moment.",
    ]);
    expect(replace).not.toHaveBeenCalled();
  });

  it.each([
    ["pending" as const, /already a request/],
    ["friends" as const, /already friends/],
  ])("offers no Add button when %s", (status, note) => {
    render(<InviteCard inviter={{ id: "alex", name: "Alex", status }} />);
    expect(screen.getByText(note)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
