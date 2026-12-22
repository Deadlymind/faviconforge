import type { Metadata } from "next";
import { Inspector } from "@/components/inspector/inspector";
import "@/styles/inspector.css";

export const metadata: Metadata = {
  title: "Look inside a favicon.ico or an icon ZIP",
  description: "Open a favicon.ico, single pictures or a ZIP of icons. See every size inside, which ones a website needs today and what is wrong with them. Nothing is uploaded.",
  alternates: { canonical: "/inspector/" },
};

export default function InspectorPage() {
  return <Inspector />;
}
