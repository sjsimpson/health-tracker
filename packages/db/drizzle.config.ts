import { existsSync } from "node:fs";

import { defineConfig } from "drizzle-kit";

const envFile = "../../.env.local";
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.FREMO_DATABASE_URL!,
  },
});
