import { CONFIG } from "@/config/config";
import { DEFAULT_SHOP_CONFIG_ROW } from "@/lib/shop/config";

export const STABLE_RELEASE_DATE = "2026-12-21T00:00:00.000Z";

/**
 * Returns a normalized canonical origin without trailing slash.
 */
export function getSiteUrl() {
  try {
    return new URL(CONFIG.SITE_URL).origin;
  } catch {
    return "http://localhost:3000";
  }
}

/**
 * Builds the cross-referenced JSON-LD `@graph` for SaharaTyre (Vapi):
 * - AutoPartsStore / LocalBusiness (authentic Vapi NAP, hours, service areas, Maps)
 * - WebSite (publisher -> business)
 * - WebApplication (provider -> business)
 */
export function buildStructuredDataGraph() {
  const siteUrl = getSiteUrl();
  const logoUrl = `${siteUrl}/logo.png`;
  const shop = DEFAULT_SHOP_CONFIG_ROW;

  const businessId = `${siteUrl}/#business`;
  const websiteId = `${siteUrl}/#website`;
  const appId = `${siteUrl}/#app`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["AutoPartsStore", "LocalBusiness"],
        "@id": businessId,
        name: shop.name,
        url: siteUrl,
        logo: {
          "@type": "ImageObject",
          url: logoUrl,
          width: 1024,
          height: 1024,
        },
        image: logoUrl,
        telephone: shop.phoneDigits,
        priceRange: "₹₹",
        address: {
          "@type": "PostalAddress",
          streetAddress:
            "Shop No 07, Amidhara Complex, Sahara Tyre, Char Rasta, near CNG Pump, Phase 1, GIDC",
          addressLocality: "Vapi",
          addressRegion: "Gujarat",
          postalCode: "396195",
          addressCountry: "IN",
        },
        areaServed: [
          { "@type": "City", name: "Vapi" },
          { "@type": "Place", name: "Chala, Vapi" },
          { "@type": "Place", name: "GIDC Phase 1, Vapi" },
          { "@type": "Place", name: "Gunjan, Vapi" },
          { "@type": "Place", name: "NH-48, Vapi" },
        ],
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: [
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
            ],
            opens: "07:30",
            closes: "21:00",
          },
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Sunday"],
            opens: "07:30",
            closes: "18:00",
          },
        ],
        hasMap: shop.mapUrl,
        sameAs: [shop.mapUrl, shop.googleReviewUrl],
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: "SaharaTyre Admin",
        url: siteUrl,
        inLanguage: "en-IN",
        publisher: { "@id": businessId },
      },
      {
        "@type": "WebApplication",
        "@id": appId,
        name: "SaharaTyre Admin Dashboard & Catalog API",
        url: siteUrl,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any",
        provider: { "@id": businessId },
      },
    ],
  };
}
