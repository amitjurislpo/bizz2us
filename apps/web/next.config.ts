import path from "node:path";
import type { NextConfig } from "next";
import { BLOG_ORIGIN } from "./src/lib/links";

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
  transpilePackages: ["@bizz2us/core", "@bizz2us/db", "@bizz2us/ui"],
  // The dev server otherwise prints every server action with its arguments, which puts sign-in
  // codes (including the default one) and passwords in the terminal.
  logging: { serverFunctions: false },
  // Next's default is 1 MB, below the upload limits. Vercel also caps a request at about 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
  devIndicators: false, // hides the round "N" badge that covers the sidebar in dev
  async redirects() {
    return [
      // Same URLs as the old website, so search engines keep what they indexed.
      // These only catch addresses that may have been typed or shared by mistake.
      { source: "/contact", destination: "/contacts", permanent: true },
      { source: "/legal/privacy", destination: "/privacy", permanent: true },
      { source: "/legal/terms", destination: "/terms", permanent: true },
      { source: "/legal/refund", destination: "/refund", permanent: true },
      // The paid expert call was withdrawn; old links land on the services list.
      {
        source: "/services/talk-to-an-expert",
        destination: "/services",
        permanent: true,
      },
      // Older draft blog paths.
      { source: "/blog/:path*", destination: "/blogs", permanent: false },
    ];
  },
  async rewrites() {
    return {
      // Live site: the existing blog is served at /blogs and takes priority over the sample
      // blog pages in this app (which are only for the test site).
      beforeFiles: BLOG_ORIGIN
        ? [
            { source: "/blogs", destination: `${BLOG_ORIGIN}/blogs` },
            {
              source: "/blogs/:path*",
              destination: `${BLOG_ORIGIN}/blogs/:path*`,
            },
          ]
        : [],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
