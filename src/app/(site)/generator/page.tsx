import type { Metadata } from "next";
import { Suspense } from "react";
import { Generator, GeneratorSkeleton } from "@/components/generator/generator";

export const metadata: Metadata = {
  title: "Favicon generator: make favicon.ico, PNG, SVG and app icons",
  description:
    "Turn an image, initials or an emoji into a full favicon package: favicon.ico (16, 32, 48), PNG and SVG icons, apple-touch-icon, maskable icons, site.webmanifest and the HTML snippet. Runs in your browser.",
  alternates: { canonical: "/generator/" },
};

export default function GeneratorPage() {
  return (
    <Suspense fallback={<GeneratorSkeleton />}>
      <Generator />
    </Suspense>
  );
}
