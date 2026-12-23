// Work that comes from outside: a draft of an earlier version, a design file from a ZIP, an address
// with ?text=…&bg=…. Nothing in it is taken on trust: what does not fit falls back to the default.
import { normalizeHex } from "./color";
import { fontChoices, resolveWeight } from "./fonts";
import { graphemes } from "./letters";
import { lowestTouch, untouched, type Touches } from "./pixels";
import { defaultDesign, defaultWebApp, type IconDesign, type Picture, type SiteMarks, type WebAppSettings, type Work } from "./types";

export const emptyWork: Work = { design: defaultDesign, app: defaultWebApp, picture: null, touches: { 16: untouched, 32: untouched } };

/** Limits of every number in a design, for the sliders and for the reader below. */
export const limits = {
  gradientAngle: [0, 360],
  radius: [0, 50],
  scale: [20, 140],
  offsetX: [-40, 40],
  offsetY: [-40, 40],
  borderWidth: [0, 12],
} as const satisfies Partial<Record<keyof IconDesign, readonly [number, number]>>;
export const mostLetters = 6;

type Loose = Record<string, unknown>;
const isRecord = (value: unknown): value is Loose => typeof value === "object" && value !== null && !Array.isArray(value);
const record = (value: unknown): Loose => (isRecord(value) ? value : {});
const one = <T extends string | number>(value: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(value as T) ? (value as T) : fallback);
const flag = (value: unknown, fallback: boolean): boolean => (typeof value === "boolean" ? value : fallback);
const words = (value: unknown, most: number, fallback: string): string => (typeof value === "string" ? value.slice(0, most) : fallback);
const colour = (value: unknown, fallback: string): string => (typeof value === "string" ? (normalizeHex(value) ?? fallback) : fallback);
const between = (value: unknown, [low, high]: readonly [number, number], fallback: number): number => (typeof value === "number" && Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : fallback);

function readDesign(value: unknown): IconDesign {
  const from = record(value);
  const base = defaultDesign;
  const small = record(from.small);
  const dark = record(from.dark);
  const marks = record(from.marks);
  const sites = Array.isArray(marks.sites) ? marks.sites.map(record) : [];
  const fontId = one(from.fontId, fontChoices.map(({ id }) => id), base.fontId);
  const readMarks = (): SiteMarks => ({
    enabled: flag(marks.enabled, base.marks.enabled),
    shape: one(marks.shape, ["corner", "bar", "dot"], base.marks.shape),
    sites: base.marks.sites.map((site) => {
      const given = sites.find((entry) => entry.id === site.id) ?? {};
      return { id: site.id, on: flag(given.on, site.on), color: colour(given.color, site.color), letter: graphemes(words(given.letter, 24, site.letter)).slice(0, 3).join("") };
    }),
  });
  return {
    source: one(from.source, ["text", "emoji", "image"], base.source),
    text: graphemes(words(from.text, 64, base.text)).slice(0, mostLetters).join(""),
    fontId,
    fontWeight: resolveWeight(fontId, between(from.fontWeight, [100, 900], base.fontWeight)),
    textColor: colour(from.textColor, base.textColor),
    emoji: words(from.emoji, 64, base.emoji),
    tint: flag(from.tint, base.tint),
    bgMode: one(from.bgMode, ["solid", "gradient", "transparent"], base.bgMode),
    bgColor: colour(from.bgColor, base.bgColor),
    bgColor2: colour(from.bgColor2, base.bgColor2),
    gradientAngle: between(from.gradientAngle, limits.gradientAngle, base.gradientAngle),
    shape: one(from.shape, ["square", "rounded", "circle"], base.shape),
    radius: between(from.radius, limits.radius, base.radius),
    scale: between(from.scale, limits.scale, base.scale),
    offsetX: between(from.offsetX, limits.offsetX, base.offsetX),
    offsetY: between(from.offsetY, limits.offsetY, base.offsetY),
    borderWidth: between(from.borderWidth, limits.borderWidth, base.borderWidth),
    borderColor: colour(from.borderColor, base.borderColor),
    snap: flag(from.snap, base.snap),
    small: {
      enabled: flag(small.enabled, false),
      upTo: one(small.upTo, [16, 32], 16),
      firstLetter: flag(small.firstLetter, false),
      noPadding: flag(small.noPadding, false),
      noBorder: flag(small.noBorder, false),
      bolder: flag(small.bolder, false),
    },
    dark: {
      enabled: flag(dark.enabled, false),
      bgMode: one(dark.bgMode, ["solid", "gradient", "transparent"], base.dark.bgMode),
      bgColor: colour(dark.bgColor, base.dark.bgColor),
      bgColor2: colour(dark.bgColor2, base.dark.bgColor2),
      textColor: colour(dark.textColor, base.dark.textColor),
      tint: flag(dark.tint, false),
    },
    marks: readMarks(),
  };
}

function readApp(value: unknown): WebAppSettings {
  const from = record(value);
  const base = defaultWebApp;
  return {
    name: words(from.name, 60, base.name),
    shortName: words(from.shortName, 30, base.shortName),
    themeColor: colour(from.themeColor, base.themeColor),
    backgroundColor: colour(from.backgroundColor, base.backgroundColor),
    display: one(from.display, ["standalone", "minimal-ui", "browser", "fullscreen"], base.display),
    basePath: words(from.basePath, 200, base.basePath),
    startUrl: words(from.startUrl, 200, base.startUrl),
    includeSvg: flag(from.includeSvg, base.includeSvg),
  };
}

const readTouches = (value: unknown, size: number): Touches =>
  Array.isArray(value) && value.length === size * size && value.every((touch) => touch === null || (Number.isInteger(touch) && touch >= lowestTouch && touch <= 0xffffffff)) ? (value as Touches) : untouched;

const readPicture = (value: unknown): Picture | null => {
  const from = record(value);
  return from.blob instanceof Blob ? { name: words(from.name, 200, "picture"), blob: from.blob } : null;
};

function checked(value: unknown): Work {
  const from = record(value);
  const touches = record(from.touches);
  return { design: readDesign(from.design), app: readApp(from.app), picture: readPicture(from.picture), touches: { 16: readTouches(touches[16], 16), 32: readTouches(touches[32], 32) } };
}
const beginning = JSON.stringify(checked(emptyWork));

/** Stored or foreign work, checked part by part. When nobody has changed anything in it, it is `emptyWork` itself. */
export function readWork(value: unknown): Work {
  const work = checked(value);
  return !work.picture && JSON.stringify(work) === beginning ? emptyWork : work;
}

/** Whether both designs show the same mark. Colours, size and place do not count. */
export const sameMark = (a: IconDesign, b: IconDesign): boolean =>
  a.source === b.source && (a.source === "emoji" ? a.emoji === b.emoji : a.source === "image" || (a.text === b.text && a.fontId === b.fontId && a.fontWeight === b.fontWeight));

/** The object with these changes in it. When they change nothing it is the very same one, which is no step for Undo. */
export function changed<T extends object>(now: T, change: Partial<T>): T {
  const next = { ...now, ...change };
  return JSON.stringify(next) === JSON.stringify(now) ? now : next;
}

/** The same icon, whatever objects it is made of. The details of the site do not count. */
export function sameIcon(a: Work, b: Work): boolean {
  const told = ({ design, touches, picture }: Work) => JSON.stringify([readDesign(design), touches, picture?.name, picture?.blob.size]);
  return a === b || told(a) === told(b);
}

/* ------------------------------------------------------------ design file */

/** Where the ZIP keeps the design, so that it can be opened again. */
export const designFolder = "design/";
export const designFile = `${designFolder}faviconforge.json`;

/** The design as files. The picture goes beside the text, but only if the icon shows it: one that was put aside stays here. */
export async function packWork({ design, app, picture: kept, touches }: Work, prepare: (picture: Picture) => Promise<Picture>): Promise<{ path: string; bytes: Uint8Array }[]> {
  const picture = design.source === "image" && kept ? await prepare(kept) : null;
  // Only the last part of the name, so that it cannot lead out of the folder.
  const name = picture ? `${designFolder}${picture.name.split(/[\\/]/).pop() || "picture"}` : null;
  const text = JSON.stringify({ madeWith: "FaviconForge", version: 1, design, app, picture: name, touches }, null, 1);
  const files = [{ path: designFile, bytes: new TextEncoder().encode(text) }];
  if (picture && name && name !== designFile) files.push({ path: name, bytes: new Uint8Array(await picture.blob.arrayBuffer()) });
  return files;
}

/** The design from a ZIP made here, or null when there is none. */
export function unpackWork(files: ReadonlyMap<string, Uint8Array<ArrayBuffer>>): Work | null {
  const file = files.get(designFile);
  if (!file) return null;
  try {
    const from = record(JSON.parse(new TextDecoder().decode(file)));
    if (from.madeWith !== "FaviconForge") return null;
    const path = typeof from.picture === "string" ? from.picture : "";
    const bytes = files.get(path);
    const name = path.slice(designFolder.length);
    return readWork({ ...from, picture: bytes ? { name, blob: new Blob([bytes], { type: /\.svg$/i.test(name) ? "image/svg+xml" : "" }) } : null });
  } catch {
    return null;
  }
}

/** A design from the address: /generator/?text=K&bg=7c3aed. Other pages can link here with it. */
export function readAddress(search: string): Partial<IconDesign> | null {
  const query = new URLSearchParams(search);
  const text = query.get("text");
  const emoji = query.get("emoji");
  const bg = normalizeHex(query.get("bg") ?? "");
  const bg2 = normalizeHex(query.get("bg2") ?? "");
  const ink = normalizeHex(query.get("ink") ?? "");
  if (!text && !emoji && !bg && !bg2 && !ink) return null;
  return {
    ...(emoji ? { source: "emoji", emoji: words(emoji, 64, "") } : text ? { source: "text", text: graphemes(text).slice(0, mostLetters).join("") } : {}),
    ...(bg ? { bgColor: bg, bgMode: bg2 && bg2 !== bg ? "gradient" : "solid" } : {}),
    ...(bg2 ? { bgColor2: bg2 } : {}),
    ...(ink ? { textColor: ink } : {}),
  };
}
