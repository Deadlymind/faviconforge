import type { Metadata } from "next";
import { Desk } from "@/components/generator/desk";
import { SiteHeader, SkipLink } from "@/components/site/site-header";
import "@/styles/board.css";
import "@/styles/places.css";
import "@/styles/generator.css";

export const metadata: Metadata = {
  title: "Favicon generator: make favicon.ico, PNG, SVG and app icons",
  description:
    "Turn an image, initials or an emoji into a full favicon package: favicon.ico (16, 32, 48), PNG and SVG icons, a dark version, apple-touch-icon, maskable icons, site.webmanifest and the HTML snippet. Paint single pixels by hand. Runs in your browser.",
  alternates: { canonical: "/generator/" },
};

export default function GeneratorPage() {
  return (
    <>
      <SkipLink />
      <SiteHeader />
      <Desk />
    </>
  );
}
