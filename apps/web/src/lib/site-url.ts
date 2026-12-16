const deploymentHost =
  process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;

/**
 * Public origin of the website (used in sitemap and structured data).
 * SITE_URL (a full origin such as https://example.com) is set for non-Vercel hosting (AWS);
 * on Vercel the deployment host is used.
 */
export const siteUrl = process.env.SITE_URL?.trim()
  ? process.env.SITE_URL.trim().replace(/\/+$/, "")
  : deploymentHost
    ? `https://${deploymentHost}`
    : "http://localhost:3000";
