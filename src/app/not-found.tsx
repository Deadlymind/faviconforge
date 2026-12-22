import Link from "next/link";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader, SkipLink } from "@/components/site/site-header";

export const metadata = {
  title: { absolute: "Page not found · FaviconForge" },
  robots: { index: false },
};

export default function NotFound() {
  return (
    <>
      <SkipLink />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="missing">
        <p className="pixel" aria-hidden="true">
          404
        </p>
        <div>
          <h1>This page could not be found</h1>
          <p>The link may be broken, or the page may have moved.</p>
          <div className="row">
            <Link href="/generator/" className="btn main">
              Open the generator
            </Link>
            <Link href="/" className="btn">
              Home
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
