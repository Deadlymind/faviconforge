import { t } from "@/i18n";
import type { SiteMark, WebAppSettings } from "./types";

export const FILES = {
  ico: "favicon.ico",
  png16: "favicon-16x16.png",
  png32: "favicon-32x32.png",
  png48: "favicon-48x48.png",
  apple: "apple-touch-icon.png",
  any192: "icon-192.png",
  any512: "icon-512.png",
  maskable192: "icon-maskable-192.png",
  maskable512: "icon-maskable-512.png",
  svg: "favicon.svg",
  manifest: "site.webmanifest",
  head: "head.html",
} as const;

export type FileGroup = "Browser tab" | "Phone home screen" | "Installed web app" | "Setup";
/** The files are listed under these headings. */
export const fileGroups: readonly FileGroup[] = ["Browser tab", "Phone home screen", "Installed web app", "Setup"];

/** "/" → "/", "assets/icons" → "/assets/icons/", "https://cdn.x/y" → "https://cdn.x/y/". */
export function normalizeBasePath(value: string): string {
  let path = value.trim().replaceAll("\\", "/");
  if (!path) return "/";
  if (!/^(https?:)?\/\//i.test(path) && !path.startsWith("/") && !path.startsWith(".")) path = `/${path}`;
  if (!path.endsWith("/")) path += "/";
  return path;
}

function escAttr(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

export interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose: "any" | "maskable";
}

function manifestIcons(base: string): ManifestIcon[] {
  return [
    { src: `${base}${FILES.any192}`, sizes: "192x192", type: "image/png", purpose: "any" },
    { src: `${base}${FILES.any512}`, sizes: "512x512", type: "image/png", purpose: "any" },
    { src: `${base}${FILES.maskable192}`, sizes: "192x192", type: "image/png", purpose: "maskable" },
    { src: `${base}${FILES.maskable512}`, sizes: "512x512", type: "image/png", purpose: "maskable" },
  ];
}

/** The name of the site. Until somebody types one it is "My Site", in the language of the page. */
export const siteName = (app: WebAppSettings): string => app.name.trim() || t("My Site");

export function buildManifest(app: WebAppSettings): string {
  const base = normalizeBasePath(app.basePath);
  const name = siteName(app);
  // The manifest sits next to the icons and its paths resolve against its own address: with a relative
  // folder such as ./icons the folder must not be repeated.
  const iconBase = base.startsWith(".") ? "" : base;
  const manifest = {
    name,
    short_name: app.shortName.trim() || name,
    icons: manifestIcons(iconBase),
    theme_color: app.themeColor,
    background_color: app.backgroundColor,
    display: app.display,
    start_url: "/",
  };
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

/** Tags for the <head> of a plain HTML page. */
export function buildHtmlSnippet(app: WebAppSettings, hasSvg: boolean): string {
  const base = normalizeBasePath(app.basePath);
  // Only one size for the ICO when there is an SVG. Told of all three, Chrome goes on from favicon.svg and
  // loads the ICO as well, as if that one fitted better. It has no dark colours.
  const lines = [`<link rel="icon" href="${escAttr(base)}${FILES.ico}" sizes="${hasSvg ? "32x32" : "16x16 32x32 48x48"}">`];
  if (hasSvg) lines.push(`<link rel="icon" href="${escAttr(base)}${FILES.svg}" type="image/svg+xml">`);
  lines.push(
    `<link rel="icon" href="${escAttr(base)}${FILES.png32}" type="image/png" sizes="32x32">`,
    `<link rel="icon" href="${escAttr(base)}${FILES.png16}" type="image/png" sizes="16x16">`,
    `<link rel="apple-touch-icon" href="${escAttr(base)}${FILES.apple}">`,
    `<link rel="manifest" href="${escAttr(base)}${FILES.manifest}">`,
    `<meta name="theme-color" content="${escAttr(app.themeColor)}">`,
  );
  return lines.join("\n");
}

/** The icon inside the page itself, for a single file that has no folder of its own. */
export function buildInlineSnippet(file: { mime: string; bytes: Uint8Array }): string {
  let binary = "";
  for (const byte of file.bytes) binary += String.fromCharCode(byte);
  return `<link rel="icon" href="data:${file.mime};base64,${btoa(binary)}">`;
}

/** Shows the marked icons on test sites, for plain HTML pages. */
export function buildSitesSnippet(sites: readonly SiteMark["id"][]): string {
  const tests: Record<SiteMark["id"], string> = { staging: `/^(staging|test|dev)\\./.test(location.hostname)`, local: `/^(localhost|127\\.|\\[::1\\])/.test(location.hostname)` };
  const choice = sites.map((id) => `${tests[id]} ? "${id}/" : `).join("");
  return `<script>
  // ${t("Test sites get the icons with the mark. Change the names to yours.")}
  const folder = ${choice}"";
  if (folder) {
    for (const link of document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')) {
      link.href = link.href.replace(/[^/]+$/, (file) => folder + file);
    }
  }
</script>`;
}

/** The same for Next.js, on the server: the address stays, the file behind it changes. */
export function buildNextSitesSnippet(sites: readonly SiteMark["id"][], hasSvg: boolean): string {
  const files = ["/favicon.ico", hasSvg ? "/icon.svg" : "/icon.png", "/apple-icon.png"];
  return `// next.config.ts
// ${t("Set ICON_SET to {names} on your test sites, and leave it out on the live one.", { names: sites.map((id) => `"${id}"`).join(" / ") })}
const set = process.env.ICON_SET;

export default {
  async rewrites() {
    const files = ${JSON.stringify(files)};
    return { beforeFiles: set ? files.map((source) => ({ source, destination: \`/\${set}\${source}\` })) : [] };
  },
};
`;
}

/** Where each file goes in a Next.js project that uses the app/ directory. */
export function nextFileMap(hasSvg: boolean): { from: string; to: string; note: string }[] {
  return [
    { from: FILES.ico, to: "app/favicon.ico", note: "Next.js adds the <link rel=\"icon\"> tag for you" },
    hasSvg
      ? { from: FILES.svg, to: "app/icon.svg", note: "Vector icon for modern browsers" }
      : { from: FILES.any192, to: "app/icon.png", note: "PNG icon for modern browsers" },
    { from: FILES.apple, to: "app/apple-icon.png", note: "iOS home screen icon" },
    { from: FILES.any192, to: "public/icon-192.png", note: "Referenced by the manifest" },
    { from: FILES.any512, to: "public/icon-512.png", note: "Referenced by the manifest" },
    { from: FILES.maskable192, to: "public/icon-maskable-192.png", note: "Referenced by the manifest" },
    { from: FILES.maskable512, to: "public/icon-maskable-512.png", note: "Referenced by the manifest" },
  ];
}

function jsString(value: string) {
  return JSON.stringify(value);
}

/** app/manifest.ts for a Next.js project. Icons are served from public/, so paths start at "/". */
export function buildNextManifest(app: WebAppSettings): string {
  const icons = manifestIcons("/")
    .map((i) => `      { src: ${jsString(i.src)}, sizes: ${jsString(i.sizes)}, type: ${jsString(i.type)}, purpose: ${jsString(i.purpose)} },`)
    .join("\n");
  const name = siteName(app);
  const shortName = app.shortName.trim() || name;
  return `import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: ${jsString(name)},
    short_name: ${jsString(shortName)},
    start_url: "/",
    display: ${jsString(app.display)},
    background_color: ${jsString(app.backgroundColor)},
    theme_color: ${jsString(app.themeColor)},
    icons: [
${icons}
    ],
  };
}
`;
}

/** What to show in the "Next.js" tab: file placement plus the two code files. */
export function buildNextSnippet(app: WebAppSettings, hasSvg: boolean): string {
  const map = nextFileMap(hasSvg);
  const width = Math.max(...map.map((m) => m.to.length), "app/manifest.ts".length);
  const tree = [
    ...map.map((m) => `// ${m.to.padEnd(width)}  ${t(m.note)}`),
    `// ${"app/manifest.ts".padEnd(width)}  ${t("The file below")}`,
  ].join("\n");
  return `// ${t("No <link> tags needed: Next.js reads these files and writes the tags itself.")}
//
${tree}

// app/manifest.ts
${buildNextManifest(app)}
// app/layout.tsx (${t("add next to your metadata export")})
import type { Viewport } from "next";

export const viewport: Viewport = {
  themeColor: ${jsString(app.themeColor)},
};
`;
}
