import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const appDir = join(__dirname, "../app/(app)");

function pages(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return pages(path);
    return entry.name === "page.tsx" ? [path] : [];
  });
}

describe("signed-in pages", () => {
  it.each(pages(appDir).map((p) => [p.slice(appDir.length)]))(
    "%s checks the session itself",
    (page) => {
      const source = readFileSync(join(appDir, page), "utf8");
      expect(source).toMatch(/requireSession\(|getSessionToday\(/);
    }
  );
});
