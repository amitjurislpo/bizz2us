import type { MetadataRoute } from "next";
import { siteUrl } from "../src/lib/site-url";

/**
 * AI / answer-engine crawlers. Stated explicitly rather than relying on the "*" rule, so a
 * future edit cannot silently block AI search visibility. Bizz2US wants to be cited in AI answers.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "anthropic-ai",
  "PerplexityBot",
  "Google-Extended",
  "Applebot-Extended",
];

/** Never useful in search results (signed-in pages and API routes). */
const PRIVATE_PATHS = ["/api/", "/account/"];

export default function robots(): MetadataRoute.Robots {
  // Search engines are blocked until ALLOW_INDEXING=true is set for the live site, so the
  // test deployment (*.vercel.app) is never indexed.
  if (process.env.ALLOW_INDEXING !== "true") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      ...AI_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: PRIVATE_PATHS,
      })),
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
