import type { Metadata } from "next";
import Link from "next/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { faqs } from "@/lib/faq";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers about FaviconForge, the free in-browser favicon generator: privacy, which files you get, favicon.ico sizes, maskable icons, SVG favicons, emoji, fonts and installing the icons.",
  alternates: { canonical: "/faq/" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="font-heading text-5xl leading-none font-black tracking-wide sm:text-6xl">Questions and answers</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        How FaviconForge works, what the files are for and how to get them onto your site.
      </p>
      <Accordion type="single" collapsible defaultValue="item-0" className="mt-10 rounded-xl border bg-card px-5">
        {faqs.map((f, i) => (
          <AccordionItem key={f.q} value={`item-${i}`}>
            <AccordionTrigger className="gap-3 text-start text-base">{f.q}</AccordionTrigger>
            <AccordionContent className="text-[15px] leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <div className="mt-12 flex flex-col items-start gap-4 rounded-xl border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="font-medium">The quickest answer is to try it</div>
          <div className="text-sm text-muted-foreground">Type a letter and watch the files appear.</div>
        </div>
        <Button asChild size="lg" className="h-auto min-h-9 max-w-full bg-brand px-4 py-2 text-center font-semibold whitespace-normal text-brand-foreground hover:bg-brand/85">
          <Link href="/generator/">Open the generator</Link>
        </Button>
      </div>
    </div>
  );
}
