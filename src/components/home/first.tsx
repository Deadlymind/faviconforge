import type { Crispness } from "@/lib/icon/analyze";
import type { FileGroup } from "@/lib/icon/snippets";

// What the home page shows before its scripts are awake: the letter F, drawn by the engine once and
// written down here. e2e/app.spec.ts compares it with what the engine draws today.
const rows = [
  ".ab##########ba.",
  "a##############a",
  "b###wwwwwwwc###b",
  "####wwwwwwwc####",
  "####wwwdddde####",
  "####www#########",
  "####www#########",
  "####wwwwwwwf####",
  "####wwwwwwwf####",
  "####wwwggggh####",
  "####www#########",
  "####www#########",
  "####www#########",
  "b##############b",
  "a##############a",
  ".ab##########ba.",
];
const colours: Record<string, string> = { "#": "#e8481c", w: "#ffffff", ".": "transparent", a: "#e7471b56", b: "#e8481cd5", c: "#fad9cf", d: "#f4a48e", e: "#f19075", f: "#ef8163", g: "#ee7655", h: "#e9562d" };
export const firstCells: readonly string[] = rows.flatMap((row) => row.split("").map((sign) => colours[sign]));

const outline = "M244.1 0L46.9 0L46.9-727.5L558.6-727.5L558.6-568.4L244.1-568.4L244.1-404.3L527.3-404.3L527.3-249L244.1-249";
/** Where the engine puts the letter: at 16 and 32 px its edges lie on the pixel grid. */
const placeFor = (size: number): string => (size === 16 ? "translate(105.19 417.21) scale(.48715)" : size === 32 ? "translate(125.65 401.28) scale(.39754)" : "translate(123.91 414.72) scale(.43632)");

/** The same icon as a drawing. A tile for a phone has no round corners of its own. */
export function FirstIcon({ size, tile = false }: { size: number; tile?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
      <rect width="512" height="512" rx={tile ? 0 : 112.64} fill="#e8481c" />
      <path fill="#ffffff" transform={placeFor(size)} d={outline} />
    </svg>
  );
}

/** The files of the first icon, with the sizes the engine gave them. They are weighed again once the section is seen. */
export const firstFiles: readonly { name: string; group: FileGroup; purpose: string; picture: boolean; size: number }[] = [
  { name: "favicon.ico", group: "Browser tab", purpose: "Classic favicon, three sizes in one file", picture: true, size: 15086 },
  { name: "favicon.svg", group: "Browser tab", purpose: "Vector favicon, sharp at any size", picture: true, size: 677 },
  { name: "favicon-16x16.png", group: "Browser tab", purpose: "Tabs and bookmarks", picture: true, size: 299 },
  { name: "favicon-32x32.png", group: "Browser tab", purpose: "High-density tabs, taskbar", picture: true, size: 453 },
  { name: "favicon-48x48.png", group: "Browser tab", purpose: "Search results, shortcuts", picture: true, size: 704 },
  { name: "apple-touch-icon.png", group: "Phone home screen", purpose: "iPhone and iPad home screen", picture: true, size: 1615 },
  { name: "icon-192.png", group: "Installed web app", purpose: "Android home screen", picture: true, size: 3614 },
  { name: "icon-512.png", group: "Installed web app", purpose: "Install prompt and splash screen", picture: true, size: 12801 },
  { name: "icon-maskable-192.png", group: "Installed web app", purpose: "Maskable, for adaptive launchers", picture: true, size: 1758 },
  { name: "icon-maskable-512.png", group: "Installed web app", purpose: "Maskable, large", picture: true, size: 7344 },
  { name: "site.webmanifest", group: "Setup", purpose: "Web app manifest", picture: false, size: 680 },
  { name: "head.html", group: "Setup", purpose: "Tags to paste into <head>", picture: false, size: 411 },
];

/** What the 16 px check says about the first icon. */
export const firstCheck: Crispness = { issues: [], readable: true, suggested: [], width: 8, height: 11, ink: 62, soft: 13, contrast: 3.9 };
