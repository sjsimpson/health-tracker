// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import AppError from "./(app)/error";
import AuthError from "./(auth)/error";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: React.ComponentProps<"a">) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

afterEach(cleanup);

describe.each([
  ["app", AppError],
  ["auth", AuthError],
])("%s error page", (_, Page) => {
  it("shows the digest but never the raw message", () => {
    const error = Object.assign(new Error("relation user_secrets missing"), {
      digest: "4242",
    });
    const { container } = render(<Page error={error} reset={() => {}} />);
    expect(container.textContent).not.toContain("user_secrets");
    expect(screen.getByText(/4242/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
