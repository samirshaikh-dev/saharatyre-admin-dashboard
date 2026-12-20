import "./globals.css";

export const metadata = {
  title: {
    default: "SaharaTyre Admin",
    template: "%s | SaharaTyre Admin",
  },
  description:
    "Counter-friendly tyre catalog and inventory management dashboard for SaharaTyre, Vapi.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-background text-text flex flex-col">
        {children}
      </body>
    </html>
  );
}
