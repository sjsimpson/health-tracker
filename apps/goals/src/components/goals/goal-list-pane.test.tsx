// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GoalListLink } from "./goal-list-link";
import { GoalListPane } from "./goal-list-pane";

let pathname = "/goals";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: React.ComponentProps<"a">) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

afterEach(cleanup);

describe("GoalListLink", () => {
  it.each([
    ["/goals/a", "page"],
    ["/goals/b", null],
    ["/goals", null],
  ])("at %s marks /goals/a current: %s", (path, current) => {
    pathname = path;
    render(
      <GoalListLink href="/goals/a" className="">
        Gym
      </GoalListLink>
    );
    expect(
      screen.getByRole("link", { name: "Gym" }).getAttribute("aria-current")
    ).toBe(current);
  });
});

describe("GoalListPane", () => {
  it("shows the list on phones only at /goals", () => {
    pathname = "/goals";
    render(<GoalListPane>list</GoalListPane>);
    expect(screen.getByLabelText("Your goals").className).not.toMatch(
      /(^|\s)hidden(\s|$)/
    );
  });

  it("hides the list below xl on a goal's page", () => {
    pathname = "/goals/a";
    render(<GoalListPane>list</GoalListPane>);
    expect(screen.getByLabelText("Your goals").className).toMatch(
      /(^|\s)hidden(\s|$)/
    );
  });
});
