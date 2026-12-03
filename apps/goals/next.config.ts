import path from "node:path";
import type { NextConfig } from "next";

import { loadEnvConfig } from "@next/env";

loadEnvConfig(path.resolve(import.meta.dirname, "../.."));

const nextConfig: NextConfig = {
  transpilePackages: ["@repo/auth", "@repo/db"],
};

export default nextConfig;
