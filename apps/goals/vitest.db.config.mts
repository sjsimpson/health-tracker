import path from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  test: {
    env: { TZ: "America/New_York" },
    include: ["src/**/*.db.test.ts"],
    fileParallelism: false,
  },
});
