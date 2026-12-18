import path from "node:path";
import type { NextConfig } from "next";

// Container builds (AWS Lightsail) set BUILD_STANDALONE=1 to get a self-contained server.
// Vercel builds leave it unset and are unchanged.
const standalone = process.env.BUILD_STANDALONE === "1";

const nextConfig: NextConfig = {
  ...(standalone
    ? {
        output: "standalone" as const,
        outputFileTracingRoot: path.join(__dirname, "../.."),
      }
    : {}),
  devIndicators: false,
  transpilePackages: ["@bizz2us/core", "@bizz2us/db", "@bizz2us/ui"],
  // The dev server otherwise prints every server action with its arguments, which puts sign-in
  // codes (including the default one) and passwords in the terminal.
  logging: { serverFunctions: false },
  // Next's default is 1 MB, below the upload limits. Vercel also caps a request at about 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "16mb" } },
};

export default nextConfig;
