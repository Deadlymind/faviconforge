import type { Metadata } from "next";
import { SavedWork } from "@/components/site/saved-work";
import { DesignNote } from "@/design/DesignSwitch";
import "@/styles/reading.css";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "FaviconForge draws your icons entirely in your browser. No uploads, no accounts, no database and no tracking.",
  alternates: { canonical: "/privacy/" },
};

const sections: { title: string; body: string[] }[] = [
  {
    title: "What happens to your images",
    body: [
      "When you choose or drop an image, your browser reads it from your device with the standard File API. It is kept on this device together with your design, so that a reload loses nothing.",
      "The icons, the ZIP file, the web manifest and the HTML snippet are generated locally and saved through your browser's normal download mechanism. Your original image is never modified.",
      "The ZIP holds your design and a copy of your picture, so that you can open it again. The copy is at most 1024 pixels wide, without the notes that cameras and drawing programs hide in a file, such as the place where a photo was taken. The design folder is not needed on your site.",
    ],
  },
  {
    title: "Data we collect",
    body: [
      "FaviconForge does not collect or transmit your images, your text, your site name or any personal information. What it remembers stays in this browser.",
      "The site is delivered as static files. Like any website, the hosting provider that serves those files may keep standard technical access logs (such as IP address, browser type and time of request) for security and reliability. These logs never contain your images or designs.",
    ],
  },
  {
    title: "Cookies and local storage",
    body: [
      "FaviconForge does not use tracking or advertising cookies.",
      "Your browser remembers your language, your theme, the icon on the home page and the work in the generator: the design, the painted pixels, your picture and the site details. The classic design keeps its own icon beside it, and this one only reads that. After the first visit it also keeps a copy of the app itself, so that it opens without a connection.",
    ],
  },
  {
    title: "Third parties",
    body: [
      "No third-party analytics, advertising or tracking scripts are loaded. The fonts used for letter icons are open-source files served from this site itself, not from a font service. The open-source libraries that read fonts and build ZIP files (opentype.js and fflate) are bundled with the site and run locally.",
      "When you send an icon to another Loadout app, it goes straight from this browser tab to the new one.",
    ],
  },
  {
    title: "Changes to this policy",
    body: ["If this policy changes, the updated version will be published on this page with a new revision date."],
  },
];

export default function PrivacyPage() {
  return (
    <div className="reading">
      <h1>Privacy policy</h1>
      <p className="lead">
        <strong>Your images stay on your device.</strong> FaviconForge has no backend: it cannot see, store or share what you make.
      </p>
      <SavedWork />
      {sections.map(({ title, body }) => (
        <section key={title} className="answers">
          <h2>{title}</h2>
          <div>
            {body.map((text) => (
              <p key={text}>{text}</p>
            ))}
            {title === "Cookies and local storage" ? <DesignNote /> : null}
          </div>
        </section>
      ))}
      <p className="quiet">Last updated: December 23, 2026</p>
    </div>
  );
}
