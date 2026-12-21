import { zipSync, type Zippable } from "fflate";
import { locale, t } from "@/i18n";
import { encodeIco } from "./ico";
import { resolveLayout } from "./layout";
import { canvasImageData, canvasToPng, renderIcon, type RenderAssets } from "./render";
import { FILES, buildHtmlSnippet, buildManifest, buildNextManifest, nextFileMap } from "./snippets";
import { buildSvg } from "./svg";
import type { IconDesign, Variant, WebAppSettings } from "./types";

export type FileGroup = "Browser tab" | "Phone home screen" | "Installed web app" | "Setup";

export interface PackageFile {
  name: string;
  group: FileGroup;
  /** What the file is for, in a few words. */
  purpose: string;
  /** Pixel sizes inside the file (several for the ICO). Empty for text files. */
  sizes: number[];
  mime: string;
  bytes: Uint8Array;
}

export interface IconPackage {
  files: PackageFile[];
  hasSvg: boolean;
  /** Markup for the <head> of a plain HTML page. */
  html: string;
}

/** Which rendition a plain favicon of the given size uses. */
export function variantForSize(design: IconDesign, size: number): Variant {
  return design.small.enabled && size <= design.small.upTo ? "small" : "standard";
}

const text = (value: string) => new TextEncoder().encode(value);

export async function buildPackage(design: IconDesign, assets: RenderAssets, app: WebAppSettings): Promise<IconPackage> {
  const render = (size: number, variant: Variant) => renderIcon(size, resolveLayout(design, variant), design, assets);

  const favicons = [16, 32, 48].map((size) => ({ size, canvas: render(size, variantForSize(design, size)) }));
  const ico = encodeIco(
    favicons.map(({ size, canvas }) => ({ width: size, height: size, data: canvasImageData(canvas).data })),
  );

  const [png16, png32, png48, apple, any192, any512, maskable192, maskable512] = await Promise.all([
    ...favicons.map((f) => canvasToPng(f.canvas)),
    canvasToPng(render(180, "apple")),
    canvasToPng(render(192, "standard")),
    canvasToPng(render(512, "standard")),
    canvasToPng(render(192, "maskable")),
    canvasToPng(render(512, "maskable")),
  ]);

  const svg = app.includeSvg ? buildSvg(design, resolveLayout(design, "standard"), assets) : null;
  const hasSvg = svg !== null;
  const html = buildHtmlSnippet(app, hasSvg);
  const png = "image/png";

  const files: PackageFile[] = [
    { name: FILES.ico, group: "Browser tab", purpose: "Classic favicon, three sizes in one file", sizes: [16, 32, 48], mime: "image/x-icon", bytes: ico },
    ...(svg
      ? [{ name: FILES.svg, group: "Browser tab" as const, purpose: "Vector favicon, sharp at any size", sizes: [], mime: "image/svg+xml", bytes: text(svg) }]
      : []),
    { name: FILES.png16, group: "Browser tab", purpose: "Tabs and bookmarks", sizes: [16], mime: png, bytes: png16 },
    { name: FILES.png32, group: "Browser tab", purpose: "High-density tabs, taskbar", sizes: [32], mime: png, bytes: png32 },
    { name: FILES.png48, group: "Browser tab", purpose: "Search results, shortcuts", sizes: [48], mime: png, bytes: png48 },
    { name: FILES.apple, group: "Phone home screen", purpose: "iPhone and iPad home screen", sizes: [180], mime: png, bytes: apple },
    { name: FILES.any192, group: "Installed web app", purpose: "Android home screen", sizes: [192], mime: png, bytes: any192 },
    { name: FILES.any512, group: "Installed web app", purpose: "Install prompt and splash screen", sizes: [512], mime: png, bytes: any512 },
    { name: FILES.maskable192, group: "Installed web app", purpose: "Maskable, for adaptive launchers", sizes: [192], mime: png, bytes: maskable192 },
    { name: FILES.maskable512, group: "Installed web app", purpose: "Maskable, large", sizes: [512], mime: png, bytes: maskable512 },
    { name: FILES.manifest, group: "Setup", purpose: "Web app manifest", sizes: [], mime: "application/manifest+json", bytes: text(buildManifest(app)) },
    { name: FILES.head, group: "Setup", purpose: "Tags to paste into <head>", sizes: [], mime: "text/html", bytes: text(`${html}\n`) },
  ];

  return { files, hasSvg, html };
}

export type ZipLayout = "standard" | "next";

// Resolve copy when the ZIP is requested, not at module initialization.
function readme(layout: ZipLayout, themeColor: string): string {
  if (layout === "standard") {
    return [
      t("FaviconForge icon package"),
      "",
      `1. ${t("Copy every file in this folder to the root of your site (next to index.html).")}`,
      `2. ${t("Paste the contents of head.html into the <head> of your pages.")}`,
      "",
      t("If you serve the icons from another folder, change the paths in head.html and in site.webmanifest to match."),
      "",
    ].join("\n");
  }
  return [
    t("FaviconForge icon package for Next.js (app directory)"),
    "",
    t("Copy public/ to the root of your project. Merge app/ into your existing app/ or src/app/ directory."),
    t("Next.js detects favicon.ico, icon.* and apple-icon.png in app/ and writes the <link> tags itself, and serves app/manifest.ts as /manifest.webmanifest."),
    "",
    t("To set the browser toolbar colour, add this to app/layout.tsx:"),
    "",
    `  export const viewport = { themeColor: ${JSON.stringify(themeColor)} };`,
    "",
  ].join("\n");
}

/** Pack the files into a ZIP, either flat for a web root or laid out for a Next.js app/ directory. */
export function zipPackage(pkg: IconPackage, layout: ZipLayout, app: WebAppSettings): Uint8Array {
  const entries: Zippable = {};
  const add = (path: string, bytes: Uint8Array, mime: string) => {
    // PNGs are already compressed; store them as they are.
    entries[path] = [bytes, { level: mime === "image/png" ? 0 : 6 }];
  };

  if (layout === "standard") {
    for (const file of pkg.files) add(file.name, file.bytes, file.mime);
  } else {
    const byName = new Map(pkg.files.map((f) => [f.name, f]));
    for (const { from, to } of nextFileMap(pkg.hasSvg)) {
      const file = byName.get(from);
      if (file) add(to, file.bytes, file.mime);
    }
    add("app/manifest.ts", text(buildNextManifest(app)), "text/plain");
  }
  add("README.txt", text(readme(layout, app.themeColor)), "text/plain");
  return zipSync(entries);
}

export function downloadBytes(bytes: Uint8Array, filename: string, mime: string) {
  const blob = new Blob([bytes as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function formatBytes(bytes: number): string {
  const unit = bytes < 1024 ? "byte" : bytes < 1024 * 1024 ? "kilobyte" : "megabyte";
  const value = unit === "byte" ? bytes : unit === "kilobyte" ? bytes / 1024 : bytes / 1024 / 1024;
  const digits = unit === "megabyte" || (unit === "kilobyte" && value < 10) ? 1 : 0;
  const language = locale();
  if (language === "en") {
    const suffix = { byte: "B", kilobyte: "KB", megabyte: "MB" }[unit];
    return `${value.toFixed(digits)} ${suffix}`;
  }
  return new Intl.NumberFormat(language, {
    style: "unit",
    unit,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/* --------------------------------------------------------------- previews */

export interface PreviewSet {
  /** What a browser tab shows at 1x and 2x (uses the simplified design when enabled). */
  tab16: string;
  tab32: string;
  /** The 16 px icon without and with the simplified design, for comparison. */
  plain16: string;
  simple16: string;
  icon48: string;
  /** The standard design, large. */
  master: string;
  apple: string;
  maskable: string;
}

export function renderPreviews(design: IconDesign, assets: RenderAssets): PreviewSet {
  const url = (size: number, variant: Variant) =>
    renderIcon(size, resolveLayout(design, variant), design, assets).toDataURL("image/png");
  const plain16 = url(16, "standard");
  const simple16 = design.small.enabled ? url(16, "small") : plain16;
  return {
    tab16: simple16,
    tab32: url(32, variantForSize(design, 32)),
    plain16,
    simple16,
    icon48: url(48, "standard"),
    master: url(320, "standard"),
    apple: url(180, "apple"),
    maskable: url(256, "maskable"),
  };
}
