import Link from "next/link";
import { LogoMark } from "./logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <LogoMark className="size-6" />
            <span className="font-heading text-xl leading-none font-extrabold tracking-wide">FaviconForge</span>
          </div>
          <p className="text-sm text-muted-foreground">Free. Icons are made in your browser and never uploaded.</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground" aria-label="Footer">
          <Link href="/generator/" className="hover:text-foreground">Generator</Link>
          <Link href="/#package" className="hover:text-foreground">What you get</Link>
          <Link href="/faq/" className="hover:text-foreground">FAQ</Link>
          <Link href="/privacy/" className="hover:text-foreground">Privacy</Link>
          <a href="/sitemap.xml" className="hover:text-foreground">Sitemap</a>
          <a href="https://deadlymind.com/loadout" className="hover:text-foreground">More free tools</a>
          <a href="https://github.com/Deadlymind/faviconforge" className="hover:text-foreground">Source on GitHub</a>
        </nav>
      </div>
    </footer>
  );
}
