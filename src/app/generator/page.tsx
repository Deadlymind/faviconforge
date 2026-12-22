import type { Metadata } from "next";
import { SiteHeader, SkipLink } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Favicon generator",
  alternates: { canonical: "/generator/" },
};

export default function GeneratorPage() {
  return (
    <>
      <SkipLink />
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <h1>Favicon generator</h1>
      </main>
    </>
  );
}
