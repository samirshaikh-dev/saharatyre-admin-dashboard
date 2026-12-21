export default function manifest() {
  return {
    name: "SaharaTyre Admin — Vapi",
    short_name: "SaharaTyre",
    description:
      "Counter-friendly tyre catalog and inventory management dashboard for SaharaTyre, Vapi.",
    start_url: "/admin",
    display: "standalone",
    background_color: "#FAF7F2",
    theme_color: "#C86D3B",
    lang: "en-IN",
    icons: [
      {
        src: "/logo.png",
        sizes: "1024x1024",
        type: "image/png",
        purpose: "any maskable",
      },
    ],
  };
}
