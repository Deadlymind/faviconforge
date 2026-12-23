import type { Metadata, Viewport } from "next";
import { Handjet, Onest } from "next/font/google";
import { Shell } from "@/components/site/shell";
import { DesignArrives } from "@/design/arrive";
import { Arrive } from "@/kit/Arrive";
import { siteConfig } from "@/lib/site";
import { LanguageRuntime } from "./language";
import "@/styles/base.css";
import "@/styles/controls.css";
import "@/styles/site.css";

// Handjet is made of pixels. ELGR sets how fine they are, ELSH their form.
const handjet = Handjet({ variable: "--font-handjet", subsets: ["latin"], axes: ["ELGR", "ELSH"], display: "swap" });
const onest = Onest({ variable: "--font-onest", subsets: ["latin"], display: "swap" });

const title = `${siteConfig.name} — ${siteConfig.tagline}`;
const card = { url: "/social/en.png", width: 1200, height: 630, alt: "FaviconForge — free favicon and app icon generator" };

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: title, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
  keywords: siteConfig.keywords,
  applicationName: siteConfig.name,
  alternates: { canonical: "/" },
  // favicon.ico was made with this app: 16, 32 and 48 px of the same drawing.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    apple: "/icons/apple.png",
  },
  openGraph: { type: "website", siteName: siteConfig.name, title, description: siteConfig.description, url: "/", images: [card] },
  twitter: { card: "summary_large_image", title, description: siteConfig.description, images: [card.url] },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#dde3ea" },
    { media: "(prefers-color-scheme: dark)", color: "#1d222b" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${handjet.variable} ${onest.variable}`}>
      <head>
        <DesignArrives here="new" />
      </head>
      <body>
        <Arrive />
        <Shell>{children}</Shell>
        <LanguageRuntime />
      </body>
    </html>
  );
}
