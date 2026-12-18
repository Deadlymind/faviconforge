export const siteConfig = {
  name: "FaviconForge",
  tagline: "Free favicon and app icon generator",
  description:
    "Make a favicon from an image, initials or an emoji, right in your browser. Get favicon.ico, PNG and SVG icons, apple-touch-icon, maskable Android icons, a web manifest and the HTML to paste. Nothing is uploaded.",
  /** Set NEXT_PUBLIC_SITE_URL at build time to your production URL. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  /** Ember orange used by the logo, the manifest and the Open Graph image. */
  themeColor: "#f2600c",
  keywords: [
    "favicon generator",
    "favicon.ico generator",
    "app icon generator",
    "apple touch icon generator",
    "maskable icon generator",
    "emoji favicon",
    "text favicon",
    "svg favicon",
    "site.webmanifest generator",
    "png to ico",
    "free favicon maker",
  ],
};

export const navLinks = [
  { href: "/#package", label: "What you get" },
  { href: "/faq/", label: "FAQ" },
  { href: "/privacy/", label: "Privacy" },
];
