// Takes icon files apart: ICO, PNG, SVG, or a whole ZIP with a manifest and tags. It says what is in
// them, which sizes a website needs today are missing, and what is wrong with the ones that are there.
// No DOM in here: pictures packed as PNG, SVG and the like are decoded by the page afterwards.
import { decodeIco, readPngHead } from "./ico";

type PictureKind = "ico" | "png" | "svg" | "jpeg" | "gif" | "webp" | "avif" | "bmp";

export interface Found {
  id: string;
  /** The file it was in, with its folder. */
  file: string;
  kind: PictureKind;
  width: number;
  height: number;
  /** Bits per pixel, where the file says so. */
  bits?: number;
  /** Colours in a palette. */
  colours?: number;
  bytes: number;
  /** Decoded already, or a file for the browser to decode. */
  pixels?: Uint8ClampedArray<ArrayBuffer>;
  blob?: Blob;
  /** The picture inside the file is damaged. */
  broken?: boolean;
  /** The table of contents of the icon file gives another size. */
  said?: { width: number; height: number };
}

type NeedId = "16" | "32" | "48" | "180" | "192" | "512" | "maskable" | "svg";
interface Need {
  id: NeedId;
  /** What it is for. */
  title: string;
  where: string;
  found: Found | null;
}

interface Problem {
  id: string;
  title: string;
  detail: string;
  values?: Record<string, string | number>;
}

export interface Report {
  pictures: Found[];
  needs: Need[];
  problems: Problem[];
  /** Files that are neither pictures nor read here. */
  others: string[];
}

export interface GivenFile {
  name: string;
  bytes: Uint8Array<ArrayBuffer>;
}

const nameOf = (path: string): string => path.slice(path.lastIndexOf("/") + 1);
/** The name of the file an address leads to. */
const fileOf = (link: string): string => nameOf(link.split(/[?#]/)[0]);
const ascii = (bytes: Uint8Array, from: number, to: number): string => String.fromCharCode(...bytes.subarray(from, to));

/** Whether a PNG is there to its last part. Browsers draw the first half of a torn one and say nothing. */
function isWhole(png: Uint8Array): boolean {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  for (let at = 8; at + 12 <= png.length; at += 12 + view.getUint32(at)) if (ascii(png, at + 4, at + 8) === "IEND") return true;
  return false;
}

/** Width and height of a JPEG, from the first frame header. */
function jpegSize(bytes: Uint8Array): { width: number; height: number } | null {
  for (let at = 2; at + 9 < bytes.length; ) {
    if (bytes[at] !== 0xff) return null;
    const mark = bytes[at + 1];
    if (mark >= 0xc0 && mark <= 0xcf && mark !== 0xc4 && mark !== 0xc8 && mark !== 0xcc) return { height: bytes[at + 5] * 256 + bytes[at + 6], width: bytes[at + 7] * 256 + bytes[at + 8] };
    at += 2 + bytes[at + 2] * 256 + bytes[at + 3];
  }
  return null;
}

/** The size of an SVG as it is written there. It has none of its own when only the shape is given. */
function svgSize(text: string): { width: number; height: number } {
  const root = /<svg\b[^>]*>/i.exec(text)?.[0] ?? "";
  const box = /\bviewBox\s*=\s*["']([^"']+)["']/i.exec(root)?.[1].trim().split(/[\s,]+/).map(Number);
  if (box?.length === 4 && box[2] > 0 && box[3] > 0) return { width: box[2], height: box[3] };
  const side = (name: string) => Number.parseFloat(new RegExp(`\\s${name}\\s*=\\s*["']([\\d.]+)`, "i").exec(root)?.[1] ?? "0");
  return { width: side("width"), height: side("height") };
}

/** What the browser saw when it drew a picture. */
export type Seen = { width: number; height: number } | "nothing";

/** What the endings promise. */
const endings: Record<string, PictureKind> = { ico: "ico", png: "png", svg: "svg", jpg: "jpeg", jpeg: "jpeg", gif: "gif", webp: "webp", avif: "avif", bmp: "bmp" };
const types: Record<Exclude<PictureKind, "ico">, string> = { png: "image/png", svg: "image/svg+xml", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", avif: "image/avif", bmp: "image/bmp" };

/** What kind of picture this is, by its first bytes. */
export function pictureKind({ name, bytes }: GivenFile): PictureKind | null {
  if (bytes.length < 4) return null;
  if (bytes[0] === 0 && bytes[1] === 0 && (bytes[2] === 1 || bytes[2] === 2) && bytes[3] === 0) return "ico";
  if (bytes[0] === 0x89 && ascii(bytes, 1, 4) === "PNG") return "png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "jpeg";
  if (ascii(bytes, 0, 3) === "GIF") return "gif";
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return "webp";
  if (/^ftypavi[fs]$/.test(ascii(bytes, 4, 12))) return "avif";
  if (ascii(bytes, 0, 2) === "BM" && /\.bmp$/i.test(name)) return "bmp";
  if (/\.svg$/i.test(name) || /<svg[\s>]/i.test(new TextDecoder().decode(bytes.subarray(0, 600)))) return "svg";
  return null;
}

/** Everything drawable in one file. */
function picturesIn(file: GivenFile): Found[] {
  const kind = pictureKind(file);
  const { name, bytes } = file;
  if (!kind) return [];
  if (kind === "ico") {
    return decodeIco(bytes).map((entry, index) => ({
      id: `${name}#${index}`,
      file: name,
      kind: entry.format === "png" ? "png" : "ico",
      width: entry.width,
      height: entry.height,
      bits: entry.bits,
      ...(entry.bits <= 8 ? { colours: 2 ** entry.bits } : {}),
      bytes: entry.size,
      ...(entry.pixels ? { pixels: entry.pixels } : {}),
      ...(entry.png ? { blob: new Blob([entry.png], { type: "image/png" }) } : {}),
      ...(entry.problem ? { broken: true } : {}),
      ...(entry.said.width !== entry.width || entry.said.height !== entry.height ? { said: entry.said } : {}),
    }));
  }
  const head = kind === "png" ? readPngHead(bytes) : null;
  const size =
    head ??
    (kind === "jpeg" ? jpegSize(bytes) : kind === "gif" ? { width: bytes[6] + bytes[7] * 256, height: bytes[8] + bytes[9] * 256 } : kind === "svg" ? svgSize(new TextDecoder().decode(bytes)) : null) ?? { width: 0, height: 0 };
  return [{ id: name, file: name, kind, width: size.width, height: size.height, ...(head ? { bits: head.bits, ...(head.colours ? { colours: head.colours } : {}) } : {}), ...(kind === "png" && !isWhole(bytes) ? { broken: true } : {}), bytes: bytes.length, blob: new Blob([bytes], { type: types[kind] }) }];
}

interface IconLink {
  src: string;
  sizes: string;
}
interface ManifestIcon extends IconLink {
  purpose: string;
}

/** The icons a web app manifest lists, or null when the text is not one. */
export function readManifest(text: string): ManifestIcon[] | null {
  try {
    const value = JSON.parse(text) as { icons?: unknown };
    if (typeof value !== "object" || value === null || !Array.isArray(value.icons)) return typeof value === "object" && value !== null && ("name" in value || "start_url" in value) ? [] : null;
    return value.icons.filter((icon): icon is Record<string, unknown> => typeof icon === "object" && icon !== null).map((icon) => ({ src: String(icon.src ?? ""), sizes: String(icon.sizes ?? ""), purpose: String(icon.purpose ?? "any") }));
  } catch {
    return null;
  }
}

/** What an attribute says, in quotes of either kind or without any. */
const attribute = (tag: string, name: string): string => {
  const [, ...ways] = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i").exec(tag) ?? [];
  return ways.find((way) => way !== undefined) ?? "";
};
/** The icons in the tags of a page. */
export const readTags = (html: string): IconLink[] =>
  [...html.matchAll(/<link\s[^>]*>/gi)].filter(([tag]) => /icon/i.test(attribute(tag, "rel"))).flatMap(([tag]) => (attribute(tag, "href") ? { src: attribute(tag, "href"), sizes: attribute(tag, "sizes") } : []));

const square = ({ width, height }: Found, side: number) => width === side && height === side;
/** Icon files hold the same size more than once, with more and with fewer colours. Browsers take the best one. */
const quality = ({ kind, bits = 32 }: Found): number => (kind === "ico" ? bits : 32);

/** `seen` has what became of the pictures when they were drawn, by their ids. Heads of files promise more than there is. */
export function inspect(files: readonly GivenFile[], seen: ReadonlyMap<string, Seen> = new Map()): Report {
  const pictures: Found[] = [];
  const problems: Problem[] = [];
  const others: string[] = [];
  const named = new Set(files.map(({ name }) => nameOf(name)));
  const listed: { icon: ManifestIcon; from: string }[] = [];
  const linked: { link: IconLink; from: string }[] = [];

  for (const file of files) {
    let found: Found[];
    try {
      found = picturesIn(file);
    } catch {
      problems.push({ id: `broken ${file.name}`, title: "{file} is damaged", detail: "Its table of contents cannot be read. Browsers will show nothing.", values: { file: nameOf(file.name) } });
      continue;
    }
    found = found.map((picture) => {
      const drawn = seen.get(picture.id);
      return !drawn ? picture : drawn === "nothing" ? { ...picture, broken: true } : { ...picture, ...drawn };
    });
    pictures.push(...found);
    if (found.length) {
      const name = nameOf(file.name);
      const kind = pictureKind(file);
      const promised = endings[/\.([a-z]+)$/i.exec(name)?.[1].toLowerCase() ?? ""];
      if (promised && kind !== promised) problems.push({ id: `renamed ${file.name}`, title: "{file} has the wrong ending", detail: "Inside it is {kind}. Somebody changed only the name. Most browsers cope, but Windows and older programs show nothing.", values: { file: name, kind: String(kind).toUpperCase() } });
      if (kind === "ico" && file.bytes.length > 120_000) problems.push({ id: `heavy ${file.name}`, title: "{file} is heavy", detail: "It weighs {size} KB, and many browsers load it on the first visit. The large pictures do not belong in it.", values: { file: name, size: Math.round(file.bytes.length / 1000) } });
      // "60x60@2x" is a picture of 120 pixels, for screens with two of them where others have one.
      const [, across, down, times = "1"] = /(\d{2,4})x(\d{2,4})(?:@(\d)x)?/.exec(name) ?? [];
      const [first] = found;
      if (across && kind !== "ico" && !first.broken && first.width && (Number(across) * Number(times) !== first.width || Number(down) * Number(times) !== first.height)) problems.push({ id: `size ${file.name}`, title: "{file} has another size than its name", detail: "The picture is {width} × {height} px.", values: { file: name, width: first.width, height: first.height } });
      continue;
    }
    const text = /\.(webmanifest|json|html?|txt)$/i.test(file.name) ? new TextDecoder().decode(file.bytes) : "";
    if (/\.webmanifest$|manifest.*\.json$/i.test(file.name)) {
      const icons = readManifest(text);
      if (!icons) problems.push({ id: "manifest", title: "{file} is not valid", detail: "It cannot be read as JSON, so browsers ignore all of it.", values: { file: nameOf(file.name) } });
      else listed.push(...icons.map((icon) => ({ icon, from: file.name })));
    }
    const links = [...listed.filter(({ from }) => from === file.name).map(({ icon }) => icon), ...(/\.html?$/i.test(file.name) ? readTags(text) : [])];
    linked.push(...links.map((link) => ({ link, from: file.name })));
    // An icon with a full address may lie anywhere, and one inside the page needs no file.
    const absent = links.filter(({ src }) => !/^([a-z]+:|\/\/)/i.test(src)).map(({ src }) => fileOf(src)).filter((name) => name && !named.has(name));
    if (absent.length) problems.push({ id: `absent ${file.name}`, title: "{file} names files that are not here", detail: "Not found: {names}", values: { file: nameOf(file.name), names: [...new Set(absent)].join(", ") } });
    others.push(file.name);
  }

  // Of two that fit, the one closer to the root of the site counts: folders hold spare copies and sets for test sites.
  const depth = ({ file }: Found) => file.split("/").length;
  const good = pictures.filter((picture) => !picture.broken).sort((a, b) => depth(a) - depth(b) || quality(b) - quality(a));
  // Launchers cut a maskable icon into a shape. Its wide margin makes it a poor stand-in for the plain one.
  const purposeOf = ({ file }: Found) => listed.filter(({ icon }) => fileOf(icon.src) === nameOf(file)).map(({ icon }) => icon.purpose).join(" ");
  const forLaunchers = (picture: Found) => /maskable/i.test(nameOf(picture.file)) || /\bmaskable\b/.test(purposeOf(picture));
  const plain = good.filter((picture) => picture.kind !== "svg" && (!forLaunchers(picture) || /\bany\b/.test(purposeOf(picture))));
  const inTab = (side: number) => plain.find((picture) => square(picture, side)) ?? null;
  const apple = plain.find((picture) => /apple/i.test(nameOf(picture.file)) && picture.width >= 180) ?? inTab(180);
  const needs: Need[] = [
    { id: "16", title: "16 px", where: "Browser tab and bookmarks", found: inTab(16) },
    { id: "32", title: "32 px", where: "Browser tab on sharp screens, taskbar", found: inTab(32) },
    { id: "48", title: "48 px", where: "Search results, desktop shortcuts", found: inTab(48) },
    { id: "svg", title: "SVG", where: "Browser tab at any size, and in dark themes", found: good.find(({ kind }) => kind === "svg") ?? null },
    { id: "180", title: "180 px", where: "iPhone and iPad home screen", found: apple },
    { id: "192", title: "192 px", where: "Android home screen", found: inTab(192) },
    { id: "512", title: "512 px", where: "Install prompt and splash screen", found: inTab(512) },
    { id: "maskable", title: "512 px, maskable", where: "Android launchers that cut icons into a shape", found: good.find((picture) => forLaunchers(picture) && (picture.kind === "svg" || picture.width >= 512)) ?? null },
  ];

  for (const picture of pictures) {
    const values = { file: nameOf(picture.file), width: picture.width, height: picture.height };
    if (picture.broken) problems.push({ id: `cut ${picture.id}`, title: "A picture in {file} is damaged", detail: picture.width ? "The {width} × {height} px picture ends too early or has an unknown format." : "This browser cannot draw it.", values });
    else if (picture.width !== picture.height) problems.push({ id: `square ${picture.id}`, title: "A picture in {file} is not square", detail: "It is {width} × {height} px. Browsers squeeze it or leave a gap.", values });
    if (picture.said && !picture.broken) problems.push({ id: `said ${picture.id}`, title: "{file} gives a wrong size", detail: "Its table of contents says {a} × {b} px, the picture is {width} × {height} px. Browsers may pick the wrong one.", values: { ...values, a: picture.said.width, b: picture.said.height } });
  }
  // The same picture is often listed twice, once for launchers.
  const promises = new Map(linked.map(({ link, from }) => [`promised ${from} ${link.src} ${link.sizes}`, { link, from }]));
  for (const [id, { link, from }] of promises) {
    const name = fileOf(link.src);
    // Several folders can hold a file of this name. One of them is meant.
    const meant = good.filter((picture) => nameOf(picture.file) === name && picture.kind !== "svg" && picture.width);
    const wrong = [...new Set(link.sizes.toLowerCase().split(/\s+/))].filter((size) => /^\d+x\d+$/.test(size) && !meant.some(({ width, height }) => size === `${width}x${height}`));
    if (!meant.length || !wrong.length) continue;
    const { width, height } = meant.reduce((best, picture) => (picture.width > best.width ? picture : best));
    problems.push({ id, title: "{file} gives a wrong size", detail: "It says {sizes} for {name}, and the picture is {width} × {height} px. Browsers may pick the wrong one.", values: { file: nameOf(from), name, sizes: wrong.join(", "), width, height } });
  }
  const better = (one: Found) => good.some((other) => other.file === one.file && other.width === one.width && other.height === one.height && quality(other) > quality(one));
  const poor = pictures.filter((picture) => !picture.broken && quality(picture) <= 8 && !better(picture));
  if (poor.length) {
    const colours = Math.max(...poor.map((picture) => 2 ** quality(picture)));
    const all = good.every((picture) => quality(picture) <= 8);
    problems.push({ id: "colours", title: all ? "The pictures have at most {colours} colours" : "Some of the pictures have at most {colours} colours", detail: "Edges are hard steps, because this format has no half-transparent pixels.", values: { colours } });
  }
  return { pictures: pictures.sort((a, b) => a.width - b.width || quality(a) - quality(b) || a.file.localeCompare(b.file)), needs, problems, others };
}

/** The picture that shows the icon best at first sight: the largest one that is not made for launchers. */
export const front = ({ pictures }: Pick<Report, "pictures">): Found | null => {
  const good = pictures.filter(({ broken }) => !broken);
  return good.findLast(({ file, kind }) => kind !== "svg" && !/maskable/i.test(nameOf(file))) ?? good.at(-1) ?? pictures[0] ?? null;
};

/** The picture to start from when the missing sizes are made: a vector if there is one, else the largest, with as many colours as it can have. */
export function bestSource(pictures: readonly Found[]): Found | null {
  const rank = (picture: Found): number[] => [picture.kind === "svg" ? 1 : 0, picture.width * picture.height, quality(picture)];
  const beats = (a: Found, b: Found): boolean => {
    const [mine, theirs] = [rank(a), rank(b)];
    const at = mine.findIndex((value, index) => value !== theirs[index]);
    return at >= 0 && mine[at] > theirs[at];
  };
  return pictures.filter(({ broken }) => !broken).reduce<Found | null>((best, picture) => (!best || beats(picture, best) ? picture : best), null);
}
