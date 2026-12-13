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

  it("never gives a custom type one of the built-in colors", () => {
    const builtIn = new Set(
      [
        "Calories",
        "Protein",
        "Gym",
        "Water",
        "Steps",
        "Reading",
        "Sleep",
        "Meditation",
      ].map(goalColor)
    );
    for (const type of Array.from({ length: 200 }, (_, i) => `Custom ${i}`)) {
      expect(builtIn.has(goalColor(type))).toBe(false);
    }
  });
});
