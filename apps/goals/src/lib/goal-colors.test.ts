import { describe, expect, it } from "vitest";

import { goalColor } from "./goal-colors";

describe("goalColor", () => {
  it("gives known goal types their own ink", () => {
    expect(goalColor("Protein")).toBe("#2b57e8");
    expect(goalColor("Gym")).toBe("#8b4fd6");
  });

  it("gives a custom type the same color every time, whatever the case", () => {
    expect(goalColor("Stretching")).toBe(goalColor("stretching"));
    expect(goalColor("Stretching")).toMatch(/^#[0-9a-f]{6}$/);
  });
});
