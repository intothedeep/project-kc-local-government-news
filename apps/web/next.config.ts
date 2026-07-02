import type { NextConfig } from "next";

// Purpose: Next.js app config for the KC local-gov briefing web surface.
// Kept minimal per KISS; add options only when a feature proves the need.
const nextConfig: NextConfig = {
  // Internal workspace packages are consumed as TS source, not prebuilt.
  transpilePackages: ["@kc/domain", "@kc/types"],
};

export default nextConfig;
