// What the home page shows before its scripts are awake: the letter F, drawn by the engine once and
// written down here. e2e/app.spec.ts compares it with what the engine draws today.
const rows = [
  ". a b # # # # # # # # # # b a .",
  "a # # # # # # # # # # # # # # a",
  "b # # # # # # # # # # # # # # b",
  "# # # # # w w w w w w w # # # #",
  "# # # # # w w w w w w w # # # #",
  "# # # # # w w w # # # # # # # #",
  "# # # # # w w w # # # # # # # #",
  "# # # # # w w w w w w # # # # #",
  "# # # # # w w w w w w # # # # #",
  "# # # # # w w w # # # # # # # #",
  "# # # # # w w w # # # # # # # #",
  "# # # # # w w w # # # # # # # #",
  "# # # # # w w w # # # # # # # #",
  "b # # # # # # # # # # # # # # b",
  "a # # # # # # # # # # # # # # a",
  ". a b # # # # # # # # # # b a .",
];
const colours: Record<string, string> = { ".": "transparent", "#": "#e8481c", w: "#ffffff", a: "#e8481c58", b: "#e8481cd3" };
export const firstCells: readonly string[] = rows.flatMap((row) => row.split(" ").map((sign) => colours[sign]));

/** The same icon as a drawing. A tile for a phone has no round corners of its own. */
export function FirstIcon({ size, tile = false }: { size: number; tile?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
      <rect width="512" height="512" rx={tile ? 0 : 112.64} fill="#e8481c" />
      <path fill="#ffffff" d="M151 97H361V168H243V224H341V290H243V414H151Z" />
    </svg>
  );
}

/** The files of the first icon, with the sizes the engine gave them. They are weighed again once the section is seen. */
export const firstFiles: readonly { name: string; purpose: string; picture: boolean; size: number }[] = [
  { name: "favicon.ico", purpose: "Classic favicon, three sizes in one file", picture: true, size: 15086 },
  { name: "favicon.svg", purpose: "Vector favicon, sharp at any size", picture: true, size: 560 },
  { name: "favicon-16x16.png", purpose: "Tabs and bookmarks", picture: true, size: 260 },
  { name: "favicon-32x32.png", purpose: "High-density tabs, taskbar", picture: true, size: 420 },
  { name: "favicon-48x48.png", purpose: "Search results, shortcuts", picture: true, size: 620 },
  { name: "apple-touch-icon.png", purpose: "iPhone and iPad home screen", picture: true, size: 1200 },
  { name: "icon-192.png", purpose: "Android home screen", picture: true, size: 1900 },
  { name: "icon-512.png", purpose: "Install prompt and splash screen", picture: true, size: 5600 },
  { name: "icon-maskable-192.png", purpose: "Maskable, for adaptive launchers", picture: true, size: 1300 },
  { name: "icon-maskable-512.png", purpose: "Maskable, large", picture: true, size: 4100 },
  { name: "site.webmanifest", purpose: "Web app manifest", picture: false, size: 760 },
  { name: "head.html", purpose: "Tags to paste into <head>", picture: false, size: 520 },
];
