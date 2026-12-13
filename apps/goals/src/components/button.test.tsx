// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Button } from "@repo/ui/components/button";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Button", () => {
  it("renders a link as a link, without Base UI's nativeButton error", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Button render={<a href="/goals/new" />}>New goal</Button>);
    expect(
      screen.getByRole("link", { name: "New goal" }).getAttribute("href")
    ).toBe("/goals/new");
    expect(error).not.toHaveBeenCalled();
  });

  it("renders a plain button", () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" }).tagName).toBe("BUTTON");
  });
});
