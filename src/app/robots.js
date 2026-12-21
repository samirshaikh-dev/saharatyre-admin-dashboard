import { getSiteUrl } from "@/lib/seo/schemas";

const PRIVATE_DISALLOW = [
  "/admin",
  "/admin/",
  "/login",
  "/api/auth/",
  "/api/admin/",
  "/api/upload",
  "/api/inquiries",
];

const PUBLIC_ALLOW = [
  "/",
  "/llms.txt",
  "/llms-full.txt",
  "/.well-known/security.txt",
  "/sitemap.xml",
];

export default function robots() {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: [
          "GPTBot",
          "OAI-SearchBot",
          "PerplexityBot",
          "Claude-SearchBot",
          "Google-Extended",
        ],
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
