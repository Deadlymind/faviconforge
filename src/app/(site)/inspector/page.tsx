import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Look inside an icon file",
  description: "Open a favicon.ico, a PNG or a ZIP of icons. See every size inside, which ones a website needs today and what is wrong with them. Nothing is uploaded.",
  alternates: { canonical: "/inspector/" },
};

export default function InspectorPage() {
  return (
    <div className="reading">
      <h1>Look inside an icon file</h1>
    </div>
  );
}
