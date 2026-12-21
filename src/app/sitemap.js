import { getSiteUrl, STABLE_RELEASE_DATE } from "@/lib/seo/schemas";

/**
 * XML Sitemap for SaharaTyre.
 * Uses a stable release timestamp (never `new Date()`) to preserve crawl trust,
 * and intentionally excludes auth-gated `/admin/*` and `/login` routes.
 */
export default function sitemap() {
  const siteUrl = getSiteUrl();

  return [
    {
      url: siteUrl,
      lastModified: STABLE_RELEASE_DATE,
      changeFrequency: "weekly",
      priority: 1,
      images: [`${siteUrl}/logo.png`],
    },
  ];
}
