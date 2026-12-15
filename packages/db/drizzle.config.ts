import { existsSync } from "node:fs";

import { defineConfig } from "drizzle-kit";

import { databaseUrl } from "./src/env";

const envFile = "../../.env.local";
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl()!,
  },
});
