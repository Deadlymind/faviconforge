import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { DesignNote } from "@/design/DesignSwitch";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "FaviconForge draws your icons entirely in your browser. No uploads, no accounts, no database and no tracking.",
  alternates: { canonical: "/privacy/" },
};

const sections: { title: string; body: string[] }[] = [
  {
    title: "The short version",
    body: [
      "FaviconForge never receives your images or your designs. Everything you make is drawn and packaged by code running inside your own browser tab. There are no servers that process data, no database and no user accounts.",
    ],
  },
  {
    title: "What happens to your images",
    body: [
      "When you choose or drop an image, your browser reads it from your device with the standard File API. It is kept in the tab's memory only while the generator is open, and is discarded when you close or reload the tab.",
      "The icons, the ZIP file, the web manifest and the HTML snippet are generated locally and saved through your browser's normal download mechanism. Your original image is never modified.",
    ],
  },
  {
    title: "Data we collect",
    body: [
      "FaviconForge does not collect, store or transmit your images, your text, your site name or any personal information.",
      "The site is delivered as static files. Like any website, the hosting provider that serves those files may keep standard technical access logs (such as IP address, browser type and time of request) for security and reliability. These logs never contain your images or designs.",
    ],
  },
  {
    title: "Cookies and local storage",
    body: [
      "FaviconForge does not use tracking or advertising cookies.",
      "Your browser’s local storage remembers your language, theme and design settings, including colours, shape, text, emoji and site details for the manifest. Uploaded images are never saved. Choose “Start over” to reset the design and site details. To remove all saved preferences, clear this site’s data in your browser.",
    ],
  },
  {
    title: "Third parties",
    body: [
      "No third-party analytics, advertising or tracking scripts are loaded. The fonts used for letter icons are open-source files served from this site itself, not from a font service. The open-source libraries that read fonts and build ZIP files (opentype.js and fflate) are bundled with the site and run locally.",
    ],
  },
  {
    title: "Working offline",
    body: [
      "Once the generator has loaded you can disconnect from the internet and keep working. This is a simple way to check for yourself that nothing is sent anywhere. A font you have not used yet needs a connection the first time you select it.",
    ],
  },
  {
    title: "Changes to this policy",
    body: ["If this policy changes, the updated version will be published on this page with a new revision date."],
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="font-heading text-5xl leading-none font-black tracking-wide sm:text-6xl">Privacy policy</h1>
      <p className="mt-3 text-sm text-muted-foreground">Last updated: December 22, 2026</p>
      <div className="mt-8 flex items-start gap-3 rounded-xl border border-brand/40 bg-brand-soft/60 p-5">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand-ink" />
        <p className="text-[15px]">
          <strong>Your images stay on your device.</strong> FaviconForge has no backend: it cannot see, store or share
          what you make.
        </p>
      </div>
      <div className="mt-10 space-y-10">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="font-heading text-2xl font-bold tracking-wide">{s.title}</h2>
            <div className="mt-3 space-y-3 leading-relaxed text-muted-foreground">
              {s.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
              {s.title === "Cookies and local storage" ? <DesignNote /> : null}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
