import { zipSync, type Zippable } from "fflate";
import { t } from "@/i18n";
import { encodeIco } from "./ico";
import { canvasToPng, type RenderAssets } from "./render";
import { makeSheet, type Purpose, type Sheet } from "./sheet";
import { FILES, buildHtmlSnippet, buildManifest, buildNextManifest, buildNextSitesSnippet, buildSitesSnippet, nextFileMap } from "./snippets";
import { buildSvg } from "./svg";
import { darkened, type SiteMark, type Work } from "./types";
import { packWork } from "./work";

export type FileGroup = "Browser tab" | "Phone home screen" | "Installed web app" | "Setup";
export const fileGroups: readonly FileGroup[] = ["Browser tab", "Phone home screen", "Installed web app", "Setup"];

export interface PackageFile {
  name: string;
  /** Where it goes in the ZIP: the name, for test sites with their folder in front. */
  path: string;
  /** The test site this file is for. */
  site: SiteMark["id"] | null;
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
  /** The test sites that have a set of their own. */
  sites: SiteMark["id"][];
  /** Markup for the <head> of a plain HTML page. */
  html: string;
}

const text = (value: string) => new TextEncoder().encode(value);
export const nameOf = (path: string): string => path.slice(path.lastIndexOf("/") + 1);

/** The icons of one set, drawn and packed. */
async function iconFiles(sheet: Sheet, dark: Sheet | null, includeSvg: boolean): Promise<PackageFile[]> {
  const base = (name: string, group: FileGroup, purpose: string) => ({ name, path: sheet.mark ? `${sheet.mark.id}/${name}` : name, site: sheet.mark?.id ?? null, group, purpose });
  const png = async (name: string, purpose: Purpose, size: number, group: FileGroup, what: string): Promise<PackageFile> => ({ ...base(name, group, what), sizes: [size], mime: "image/png", bytes: await canvasToPng(sheet.canvas(purpose, size)) });
  const svg = includeSvg ? buildSvg(sheet, dark) : null;
  const ico = encodeIco([16, 32, 48].map((size) => ({ width: size, height: size, data: sheet.data("tab", size) })));
  return [
    { ...base(FILES.ico, "Browser tab", "Classic favicon, three sizes in one file"), sizes: [16, 32, 48], mime: "image/x-icon", bytes: ico },
    ...(svg ? [{ ...base(FILES.svg, "Browser tab", "Vector favicon, sharp at any size"), sizes: [], mime: "image/svg+xml", bytes: text(svg) }] : []),
    ...(await Promise.all([
      png(FILES.png16, "tab", 16, "Browser tab", "Tabs and bookmarks"),
      png(FILES.png32, "tab", 32, "Browser tab", "High-density tabs, taskbar"),
      png(FILES.png48, "tab", 48, "Browser tab", "Search results, shortcuts"),
      png(FILES.apple, "apple", 180, "Phone home screen", "iPhone and iPad home screen"),
      png(FILES.any192, "app", 192, "Installed web app", "Android home screen"),
      png(FILES.any512, "app", 512, "Installed web app", "Install prompt and splash screen"),
      png(FILES.maskable192, "maskable", 192, "Installed web app", "Maskable, for adaptive launchers"),
      png(FILES.maskable512, "maskable", 512, "Installed web app", "Maskable, large"),
    ])),
  ];
}

export async function buildPackage(work: Work, assets: RenderAssets): Promise<IconPackage> {
  const { design, app } = work;
  const night = design.dark.enabled ? { ...work, design: darkened(design) } : null;
  const marks = design.marks.enabled ? design.marks.sites.filter(({ on }) => on) : [];
  const sets = await Promise.all([null, ...marks].map((mark) => iconFiles(makeSheet(work, assets, mark), night && makeSheet(night, assets, mark), app.includeSvg)));
  const hasSvg = sets[0].some(({ name }) => name === FILES.svg);
  const sites = marks.map(({ id }) => id);
  const html = buildHtmlSnippet(app, hasSvg);
  const setup = (name: string, purpose: string, mime: string, value: string): PackageFile => ({ name, path: name, site: null, group: "Setup", purpose, sizes: [], mime, bytes: text(value) });
  return {
    files: [
      ...sets[0],
      setup(FILES.manifest, "Web app manifest", "application/manifest+json", buildManifest(app)),
      setup(FILES.head, "Tags to paste into <head>", "text/html", `${html}\n${sites.length ? `${buildSitesSnippet(sites)}\n` : ""}`),
      ...sets.slice(1).flat(),
    ],
    hasSvg,
    sites,
    html,
  };
}

export type ZipLayout = "standard" | "next";
export const zipNames: Record<ZipLayout, string> = { standard: "favicons.zip", next: "favicons-nextjs.zip" };

// Resolve copy when the ZIP is requested, not at module initialization.
function readme(layout: ZipLayout, pkg: IconPackage, themeColor: string): string {
  const design = t("The design folder is not needed on your site. Drop this ZIP on FaviconForge to go on with the design.");
  if (layout === "standard") {
    return [
      t("FaviconForge icon package"),
      "",
      `1. ${t("Copy every file in this folder to the root of your site (next to index.html).")}`,
      `2. ${t("Paste the contents of head.html into the <head> of your pages.")}`,
      "",
      t("If you serve the icons from another folder, change the paths in head.html and in site.webmanifest to match."),
      "",
      ...(pkg.sites.length ? [t("The folders {names} hold the same icons with a mark for test sites. The script in head.html picks them by the address of the page.", { names: pkg.sites.map((id) => `${id}/`).join(", ") }), ""] : []),
      design,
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
    ...(pkg.sites.length ? [t("The marked icons for test sites are in public/. This switches them on:"), "", buildNextSitesSnippet(pkg.sites, pkg.hasSvg)] : []),
    design,
    "",
  ].join("\n");
}

/** Where a marked icon goes in a Next.js project, by the name it has here. */
const nextNames: Record<string, string> = { [FILES.ico]: "favicon.ico", [FILES.svg]: "icon.svg", [FILES.any192]: "icon.png", [FILES.apple]: "apple-icon.png" };

/** Pack the files into a ZIP, either flat for a web root or laid out for a Next.js app/ directory. */
export async function zipPackage(pkg: IconPackage, layout: ZipLayout, work: Work): Promise<Uint8Array<ArrayBuffer>> {
  const entries: Zippable = {};
  const add = (path: string, bytes: Uint8Array, stored = false) => {
    // PNGs are already compressed; store them as they are.
    entries[path] = [bytes, { level: stored ? 0 : 6 }];
  };
  if (layout === "standard") {
    for (const file of pkg.files) add(file.path, file.bytes, file.mime === "image/png");
  } else {
    const byPath = new Map(pkg.files.map((file) => [file.path, file]));
    for (const { from, to } of nextFileMap(pkg.hasSvg)) {
      const file = byPath.get(from);
      if (file) add(to, file.bytes, file.mime === "image/png");
    }
    for (const file of pkg.files) if (file.site && nextNames[file.name]) add(`public/${file.site}/${nextNames[file.name]}`, file.bytes, file.mime === "image/png");
    add("app/manifest.ts", text(buildNextManifest(work.app)));
  }
  for (const { path, bytes } of await packWork(work)) add(path, bytes, !path.endsWith(".json") && !path.endsWith(".svg"));
  add("README.txt", text(readme(layout, pkg, work.app.themeColor)));
  return zipSync(entries);
}
