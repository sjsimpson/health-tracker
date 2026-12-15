import path from "node:path";
import type { NextConfig } from "next";

import { loadEnvConfig } from "@next/env";

// forceReload: Next already loaded (and cached) env for apps/health before importing this file
loadEnvConfig(
  path.resolve(import.meta.dirname, "../.."),
  process.env.NODE_ENV !== "production",
  console,
  true
);

// The root .env.local points the auth URL at Goals; Health runs on its own origin
if (process.env.FREMO_HEALTH_URL)
  process.env.FREMO_AUTH_URL = process.env.FREMO_HEALTH_URL;
else if (process.env.NODE_ENV !== "production") {
  process.env.FREMO_AUTH_URL = "http://localhost:3001";
}

const nextConfig: NextConfig = {
  transpilePackages: ["@repo/auth", "@repo/db", "@repo/ui"],
};

export default nextConfig;
