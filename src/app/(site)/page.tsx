import Link from "next/link";
import { HeroForge } from "@/components/landing/hero-forge";
import { Button } from "@/components/ui/button";
import { faqs } from "@/lib/faq";
import { siteConfig } from "@/lib/site";

const files: { name: string; pixels: string; use: string }[] = [
  { name: "favicon.ico", pixels: "16, 32, 48", use: "The classic favicon. Every browser and Windows itself can read it." },
  { name: "favicon.svg", pixels: "Vector", use: "Sharp at any size. Made when your design is text, an emoji or an SVG." },
  { name: "favicon-16x16.png", pixels: "16", use: "Tabs and bookmark bars." },
  { name: "favicon-32x32.png", pixels: "32", use: "High-density tabs and the taskbar." },
  { name: "favicon-48x48.png", pixels: "48", use: "Search results and desktop shortcuts." },
  { name: "apple-touch-icon.png", pixels: "180", use: "The iPhone and iPad home screen." },
  { name: "icon-192.png", pixels: "192", use: "The Android home screen." },
  { name: "icon-512.png", pixels: "512", use: "Install prompts and splash screens." },
  { name: "icon-maskable-192.png", pixels: "192", use: "Android launchers that cut icons into their own shape." },
  { name: "icon-maskable-512.png", pixels: "512", use: "Large maskable icon for Android launchers." },
  { name: "site.webmanifest", pixels: "Text", use: "Tells browsers your site's name, colours and icons." },
  { name: "head.html", pixels: "Text", use: "The tags to paste into your pages." },
];

const steps = [
  {
    title: "Pick a source",
    text: "Upload a PNG, JPEG, WebP or SVG, type one or two letters in one of seven fonts, or choose an emoji.",
  },
  {
    title: "Shape it",
    text: "Set a solid colour, a gradient or no background, choose square, rounded or circle, then adjust size, position and border.",
  },
  {
    title: "Download and paste",
    text: "Take the ZIP, copy the files to your site and paste the snippet. There is a ready-made layout for Next.js too.",
  },
];

const checks = [
  {
    title: "See it where it will live",
    text: "A light tab, a dark tab, a bookmark bar, a search result, an iPhone home screen and an Android launcher, all drawn from the real files.",
  },
  {
    title: "Catch a blurry 16 px icon",
    text: "The 16 px check measures your mark pixel by pixel and tells you when letters, padding, thin strokes or weak contrast will not survive a browser tab.",
  },
  {
    title: "Ship a simpler small size",
    text: "Keep your full design at 512 pixels and let the tab icon use one letter, a heavier weight or no padding. One switch, and favicon.ico follows.",
  },
  {
    title: "Stay inside the safe zone",
    text: "Maskable icons are resized to fit the circle Android guarantees to show, and the preview lets you try each launcher shape.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: siteConfig.name,
  description: siteConfig.description,
  url: siteConfig.url,
  applicationCategory: "DesignApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires a modern browser with JavaScript enabled",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="border-b border-border/70">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:gap-14 lg:py-20">
          <div>
            <h1 className="font-heading text-[clamp(3rem,7.2vw,5.75rem)] leading-[0.92] font-black tracking-wide text-balance">
              A favicon that still reads at 16 pixels.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Start from a logo, your initials or an emoji. FaviconForge makes every icon file a site needs, shows each one
              where browsers and phones put it, and warns you before a design turns to mush in a tab.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Button asChild size="lg" className="h-auto min-h-11 max-w-full bg-brand px-5 py-2 text-center text-[15px] font-semibold whitespace-normal text-brand-foreground hover:bg-brand/85">
                <Link href="/generator/">Open the generator</Link>
              </Button>
              <span className="text-sm text-muted-foreground">Free, no sign-up. Your images never leave your browser.</span>
            </div>
          </div>
          <HeroForge />
        </div>
      </section>

      <section id="package" className="border-b border-border/70">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
          <div>
            <h2 className="font-heading text-5xl leading-[0.95] font-extrabold tracking-wide">Every icon file, one download</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Browsers, phones and search engines each ask for a different file. You get all of them from one design, with
              the favicon.ico container encoded right in your browser.
            </p>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Take the ZIP, or download any single file from the list in the generator.
            </p>
          </div>
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full min-w-[32rem] text-sm">
              <caption className="sr-only">Files in the generated package</caption>
              <thead className="text-start text-[13px] text-muted-foreground">
                <tr className="border-b">
                  <th scope="col" className="px-4 py-2.5 font-medium sm:px-5">File</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Pixels</th>
                  <th scope="col" className="px-3 py-2.5 font-medium sm:pr-5">What it is for</th>
                </tr>
              </thead>
              <tbody>
                {files.map((f) => (
                  <tr key={f.name} className="border-b border-border/60 last:border-b-0">
                    <td className="px-4 py-2.5 font-mono text-[13px] whitespace-nowrap sm:px-5"><bdi dir="ltr" translate="no">{f.name}</bdi></td>
                    <td className="tabular px-3 py-2.5 whitespace-nowrap text-muted-foreground">{f.pixels}</td>
                    <td className="px-3 py-2.5 text-muted-foreground sm:pe-5">{f.use}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="border-b border-border/70">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <h2 className="max-w-2xl font-heading text-5xl leading-[0.95] font-extrabold tracking-wide">
            Checked before it reaches your site
          </h2>
          <dl className="mt-10 grid gap-x-12 gap-y-9 md:grid-cols-2">
            {checks.map((c) => (
              <div key={c.title} className="border-t-2 border-foreground pt-4">
                <dt className="font-heading text-2xl font-bold tracking-wide">{c.title}</dt>
                <dd className="mt-2 max-w-prose leading-relaxed text-muted-foreground">{c.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-b border-border/70 bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <h2 className="font-heading text-5xl leading-[0.95] font-extrabold tracking-wide">Three steps</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand font-heading text-2xl font-black text-brand-foreground"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-heading text-2xl leading-tight font-bold tracking-wide">{s.title}</h3>
                  <p className="mt-1.5 leading-relaxed text-muted-foreground">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-b border-border/70">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
          <div>
            <h2 className="font-heading text-5xl leading-[0.95] font-extrabold tracking-wide">Nothing is uploaded</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              FaviconForge is a static page. Your image is read, drawn and packed by your own browser, so there is no
              server that could keep a copy. Load the page, go offline, and it still works.
            </p>
            <p className="mt-4">
              <Link href="/privacy/" className="font-medium text-brand-ink underline underline-offset-4">
                Read the privacy policy
              </Link>
            </p>
          </div>
          <div>
            <dl className="divide-y divide-border rounded-xl border bg-card">
              {faqs.slice(2, 7).map((f) => (
                <div key={f.q} className="px-5 py-4">
                  <dt className="font-medium">{f.q}</dt>
                  <dd className="mt-1.5 max-w-[72ch] text-[15px] leading-relaxed text-muted-foreground">{f.a}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4">
              <Link href="/faq/" className="font-medium text-brand-ink underline underline-offset-4">
                All questions and answers
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-14 sm:px-6 sm:py-20 md:flex-row md:items-center md:justify-between">
          <h2 className="max-w-2xl font-heading text-5xl leading-[0.95] font-extrabold tracking-wide">
            Your tab deserves better than a grey globe.
          </h2>
          <Button asChild size="lg" className="h-auto min-h-11 max-w-full shrink-0 bg-brand px-5 py-2 text-center text-[15px] font-semibold whitespace-normal text-brand-foreground hover:bg-brand/85">
            <Link href="/generator/">Make your favicon</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
