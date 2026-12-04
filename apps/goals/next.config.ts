import path from "node:path";
import type { NextConfig } from "next";

import { loadEnvConfig } from "@next/env";

// forceReload: Next already loaded (and cached) env for apps/goals before importing this file
loadEnvConfig(
  path.resolve(import.meta.dirname, "../.."),
  process.env.NODE_ENV !== "production",
  console,
  true
);

const nextConfig: NextConfig = {
  transpilePackages: ["@repo/auth", "@repo/db", "@repo/ui"],
};

export default nextConfig;
