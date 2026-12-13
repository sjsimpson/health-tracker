import { describe, expect, it } from "vitest";

import { customPalette, goalColor, knownTypeColors } from "./goal-colors";

function lab(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const f = (v: number) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
  const y = f(r * 0.2126 + g * 0.7152 + b * 0.0722);
  const z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

function distance(a: string, b: string) {
  const [p, q] = [lab(a), lab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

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
    const builtIn = new Set(Object.values(knownTypeColors));
    for (const type of Array.from({ length: 200 }, (_, i) => `Custom ${i}`)) {
      expect(builtIn.has(goalColor(type))).toBe(false);
    }
  });

  it("keeps custom colors easy to tell from built-ins and each other", () => {
    expect(new Set(customPalette).size).toBe(customPalette.length);
    for (const custom of customPalette) {
      for (const known of Object.values(knownTypeColors)) {
        expect(distance(custom, known)).toBeGreaterThan(25);
      }
    }
    customPalette.forEach((a, i) =>
      customPalette.slice(i + 1).forEach((b) => {
        expect(distance(a, b)).toBeGreaterThan(20);
      })
    );
  });
});
