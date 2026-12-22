import type { Art } from "./art";

export const siteConfig = {
  name: "FaviconForge",
  tagline: "Free favicon and app icon generator",
  description:
    "Make a favicon from letters, an emoji or an image, and paint its 16 pixels by hand. Get favicon.ico, PNG and SVG icons with a dark version, apple-touch-icon, maskable Android icons, a web manifest and the HTML to paste. Nothing is uploaded.",
  /** Set NEXT_PUBLIC_SITE_URL at build time to your production URL. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  source: "https://github.com/Deadlymind/faviconforge",
  loadout: "https://deadlymind.com/loadout",
  keywords: [
    "favicon generator",
    "favicon.ico generator",
    "favicon pixel editor",
    "app icon generator",
    "apple touch icon generator",
    "maskable icon generator",
    "emoji favicon",
    "text favicon",
    "svg favicon dark mode",
    "ico file viewer",
    "site.webmanifest generator",
    "png to ico",
    "free favicon maker",
  ],
};

/** The pages, in the order of their tabs. The command palette offers them too. */
export const pages: readonly { href: string; title: string; icon: Art }[] = [
  { href: "/generator/", title: "Generator", icon: "anvil" },
  { href: "/inspector/", title: "Inspector", icon: "lens" },
  { href: "/faq/", title: "FAQ", icon: "question" },
  { href: "/privacy/", title: "Privacy", icon: "lock" },
];
