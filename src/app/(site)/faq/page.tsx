import type { Metadata } from "next";
import { Answers } from "@/components/site/answers";
import { faqGroups } from "@/lib/faq";
import "@/styles/reading.css";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers about FaviconForge, the free in-browser favicon generator: painting pixels, dark favicons, favicon.ico sizes, maskable icons, SVG favicons, emoji, fonts, privacy and installing the icons.",
  alternates: { canonical: "/faq/" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqGroups.flatMap(({ answers }) => answers.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }))),
};

export default function FaqPage() {
  return (
    <div className="reading">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1>Questions and answers</h1>
      <Answers />
    </div>
  );
}
