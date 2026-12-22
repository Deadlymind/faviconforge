import type { Crispness } from "@/lib/icon/analyze";

// What the home page shows before its scripts are awake: the letter F, drawn by the engine once and
// written down here. e2e/app.spec.ts compares it with what the engine draws today.
const rows = [
  ".ab##########bc.",
  "d##############e",
  "f###wwwwwwwg###f",
  "h###wwwwwwwg###h",
  "####wwwiiiij####",
  "####www#########",
  "####www#########",
  "####wwwwwwwk####",
  "####wwwwwwwk####",
  "####wwwllllm####",
  "####www#########",
  "####www#########",
  "####www#########",
  "n##############f",
  "o##############o",
  "pqr##########rqp",
];
const colours: Record<string, string> = { "#": "#e8481c", w: "#ffffff", ".": "transparent", a: "#e7471a6b", b: "#e8471cd3", c: "#e9481b67", d: "#e8481c78", e: "#e8471b70", f: "#e7481bd8", g: "#fad9cf", h: "#e7481cf8", i: "#f4a48e", j: "#f19075", k: "#ef8163", l: "#ee7655", m: "#e9562d", n: "#e7481be0", o: "#e7481c80", p: "#ea40150c", q: "#e8471a88", r: "#e8471cd4" };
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
export const firstFiles: readonly { name: string; purpose: string; picture: boolean; size: number }[] = [
  { name: "favicon.ico", purpose: "Classic favicon, three sizes in one file", picture: true, size: 15086 },
  { name: "favicon.svg", purpose: "Vector favicon, sharp at any size", picture: true, size: 677 },
  { name: "favicon-16x16.png", purpose: "Tabs and bookmarks", picture: true, size: 333 },
  { name: "favicon-32x32.png", purpose: "High-density tabs, taskbar", picture: true, size: 511 },
  { name: "favicon-48x48.png", purpose: "Search results, shortcuts", picture: true, size: 805 },
  { name: "apple-touch-icon.png", purpose: "iPhone and iPad home screen", picture: true, size: 1615 },
  { name: "icon-192.png", purpose: "Android home screen", picture: true, size: 3614 },
  { name: "icon-512.png", purpose: "Install prompt and splash screen", picture: true, size: 12801 },
  { name: "icon-maskable-192.png", purpose: "Maskable, for adaptive launchers", picture: true, size: 1758 },
  { name: "icon-maskable-512.png", purpose: "Maskable, large", picture: true, size: 7344 },
  { name: "site.webmanifest", purpose: "Web app manifest", picture: false, size: 680 },
  { name: "head.html", purpose: "Tags to paste into <head>", picture: false, size: 423 },
];

/** What the 16 px check says about the first icon. */
export const firstCheck: Crispness = { issues: [], readable: true, suggested: [], width: 8, height: 11, ink: 62, soft: 13, contrast: 3.9 };
