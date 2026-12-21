import { buildStructuredDataGraph, getSiteUrl } from "@/lib/seo/schemas";
import "./globals.css";

const SITE_TITLE = "SaharaTyre Admin";
const SITE_DESCRIPTION =
  "Counter-friendly tyre catalog and inventory management dashboard for SaharaTyre, Vapi.";

const STRUCTURED_DATA_JSON = JSON.stringify(buildStructuredDataGraph()).replace(
  /</g,
  "\\u003c",
);

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF7F2" },
    { media: "(prefers-color-scheme: dark)", color: "#12100E" },
  ],
};

export const metadata = {
  metadataBase: new URL(getSiteUrl()),
  applicationName: SITE_TITLE,
  title: {
    default: SITE_TITLE,
    template: "%s | SaharaTyre Admin",
  },
  description: SITE_DESCRIPTION,
  category: "automotive",
  authors: [{ name: "SaharaTyre, Vapi" }],
  creator: "SaharaTyre",
  publisher: "SaharaTyre",
  alternates: {
    canonical: "/",
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  icons: {
    icon: [{ url: "/logo.png", type: "image/png" }],
    shortcut: ["/logo.png"],
    apple: [{ url: "/logo.png", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "SaharaTyre",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/logo.png",
        width: 1024,
        height: 1024,
        alt: "SaharaTyre Vapi Logo",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/logo.png"],
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD serialized with `<` escaped as `\u003c` from trusted server constants.
          dangerouslySetInnerHTML={{ __html: STRUCTURED_DATA_JSON }}
        />
      </head>
      <body className="min-h-full bg-background text-text flex flex-col">
        {children}
      </body>
    </html>
  );
}
