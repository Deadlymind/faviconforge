import type { Font } from "opentype.js";
import { fontKey, heaviestWeight, loadFont, resolveWeight } from "./fonts";
import { largestOf } from "./ico";
import { firstGrapheme } from "./letters";
import { buildMips, canvasToPng, createCanvas, context, makeEmojiSprite, markFont, type RenderAssets } from "./render";
import type { IconLook, ImageAsset, Picture } from "./types";

export const pictureTypes = ".svg,.png,.jpg,.jpeg,.webp,.avif,.gif,.bmp,.ico,image/svg+xml,image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp,image/x-icon,image/vnd.microsoft.icon";
const maxPictureBytes = 25 * 1024 * 1024;

type FileKind = "svg" | "ico" | "raster" | "zip";

/** Goes by the first bytes: a name can say anything. */
export async function kindOf(file: Blob, name: string): Promise<FileKind | null> {
  const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  const starts = (...bytes: number[]) => bytes.every((byte, index) => head[index] === byte);
  if (starts(0x50, 0x4b, 3, 4) || starts(0x50, 0x4b, 5, 6)) return "zip";
  if (starts(0, 0, 1, 0) || starts(0, 0, 2, 0)) return "ico";
  if (starts(0x89, 0x50, 0x4e, 0x47) || starts(0xff, 0xd8) || starts(0x47, 0x49, 0x46) || starts(0x42, 0x4d)) return "raster";
  const text = new TextDecoder("latin1").decode(head);
  if (/^RIFF[\s\S]{4}WEBP/.test(text) || /^[\s\S]{4}ftypavi[fs]/.test(text)) return "raster";
  if (/\.svg$/i.test(name) || file.type === "image/svg+xml" || /^\W*<(\?xml|svg|!doctype svg|!--)/i.test(text)) return "svg";
  return null;
}

function loadElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const element = new Image();
    element.decoding = "async";
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error("The image could not be decoded. It may be damaged or in an unsupported format."));
    element.src = url;
  });
}

function parseLength(value: string | null): number | null {
  if (!value) return null;
  const match = /^\s*([0-9]*\.?[0-9]+)(px|pt|pc|mm|cm|in)?\s*$/.exec(value);
  if (!match) return null;
  const perUnit: Record<string, number> = { px: 1, pt: 96 / 72, pc: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 };
  const number = Number(match[1]) * (perUnit[match[2] ?? "px"] ?? 1);
  return number > 0 ? number : null;
}

const elsewhere = /^\s*(https?:)?\/\//i;
/** What drawing programs leave for themselves: names of people, folders of their computers, and often most of the weight. */
const editors = /inkscape|sodipodi|ns\.adobe\.com|bohemiancoding|figma\.com|serif\.com|corel/i;

/**
 * Parse an uploaded SVG, strip anything executable and all notes, and give the root explicit
 * pixel dimensions so every browser can rasterise it on a canvas.
 */
function normaliseSvg(source: string): { text: string; width: number; height: number; outside: boolean; liveText: boolean } {
  const doc = new DOMParser().parseFromString(source, "image/svg+xml");
  const root = doc.documentElement;
  if (!root || root.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) {
    throw new Error("This SVG file could not be read. Check that it is a valid SVG.");
  }

  // The text of the drawing goes into favicon.svg, for everybody to read.
  const notes: Node[] = [];
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_COMMENT);
  while (walker.nextNode()) notes.push(walker.currentNode);
  for (const node of notes) node.parentNode?.removeChild(node);
  for (const node of doc.querySelectorAll("script, metadata")) node.remove();
  let outside = false;
  for (const node of doc.querySelectorAll("*")) {
    if (editors.test(node.namespaceURI ?? "") || editors.test(node.getAttribute("requiredExtensions") ?? "")) {
      node.remove();
      continue;
    }
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name.toLowerCase();
      if (editors.test(attr.namespaceURI ?? "") || (name.startsWith("xmlns:") && editors.test(attr.value))) node.removeAttributeNode(attr);
      else if (name.startsWith("on")) node.removeAttribute(attr.name);
      else if (name === "href" || name === "xlink:href") {
        if (/^\s*javascript:/i.test(attr.value)) node.removeAttribute(attr.name);
        else if (elsewhere.test(attr.value) && node.localName !== "a") outside = true;
      }
    }
    if (node.localName === "style" && /@import|url\(\s*["']?\s*(https?:)?\/\//i.test(node.textContent ?? "")) outside = true;
  }

  let width = parseLength(root.getAttribute("width"));
  let height = parseLength(root.getAttribute("height"));
  const viewBox = (root.getAttribute("viewBox") ?? "")
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (viewBox.length === 4 && viewBox.every(Number.isFinite) && viewBox[2] > 0 && viewBox[3] > 0) {
    width = viewBox[2];
    height = viewBox[3];
  } else if (width && height) {
    root.setAttribute("viewBox", `0 0 ${width} ${height}`);
  } else {
    width = 512;
    height = 512;
    // Without a viewBox the copy inside favicon.svg was drawn unscaled and cut off.
    root.setAttribute("viewBox", "0 0 512 512");
  }

  const scale = 512 / Math.max(width, height);
  const w = Math.max(1, Math.round(width * scale * 100) / 100);
  const h = Math.max(1, Math.round(height * scale * 100) / 100);
  root.setAttribute("width", String(w));
  root.setAttribute("height", String(h));
  if (!root.getAttribute("xmlns")) root.setAttribute("xmlns", "http://www.w3.org/2000/svg");

  return { text: new XMLSerializer().serializeToString(root), width: w, height: h, outside, liveText: Array.from(doc.querySelectorAll("text")).some((node) => node.textContent?.trim()) };
}

async function readSvg(name: string, blob: Blob): Promise<ImageAsset> {
  const { text, width, height, outside, liveText } = normaliseSvg(await blob.text());
  // PNG and ICO files have one look. A picture with colours of its own for dark themes is drawn in
  // the light ones, whatever this computer is set to.
  const light = text.replace(/\(\s*prefers-color-scheme\s*:\s*dark\s*\)/gi, "(max-width: 0)").replace(/\(\s*prefers-color-scheme\s*:\s*light\s*\)/gi, "(min-width: 0)");
  // A data URL: Chromium taints the canvas for a blob-URL SVG that contains <foreignObject> (draw.io and
  // mermaid exports), and then nothing can be read back.
  const element = await loadElement(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(light)}`);
  return { name, element, width, height, isSvg: true, svgText: text, outside, liveText, mips: [] };
}

async function readRaster(name: string, blob: Blob): Promise<ImageAsset> {
  const url = URL.createObjectURL(blob);
  try {
    const element = await loadElement(url);
    const { naturalWidth: width, naturalHeight: height } = element;
    if (!width || !height) throw new Error("The image has no size. Try another file.");
    return { name, element: null, width, height, isSvg: false, mips: buildMips(element, width, height) };
  } finally {
    // The shrunk copies are all that is needed from here on.
    URL.revokeObjectURL(url);
  }
}

/** The largest picture of an icon file. Browsers would pick one that suits them. */
async function readIcon(name: string, blob: Blob): Promise<ImageAsset> {
  const best = largestOf(new Uint8Array(await blob.arrayBuffer()));
  if (!best) throw new Error("This icon file holds no picture that can be read.");
  if (best.png) return readRaster(name, new Blob([best.png], { type: "image/png" }));
  if (!best.pixels) throw new Error("This icon file holds no picture that can be read.");
  const canvas = createCanvas(best.width, best.height);
  context(canvas).putImageData(new ImageData(best.pixels, best.width, best.height), 0, 0);
  return { name, element: null, width: best.width, height: best.height, isSvg: false, mips: buildMips(canvas, best.width, best.height) };
}

const pictures = new WeakMap<Blob, Promise<ImageAsset>>();

/** Reads a picture once, however often undo brings it back. */
export function loadPicture({ name, blob }: Picture): Promise<ImageAsset> {
  let pending = pictures.get(blob);
  if (!pending) {
    pending = (async () => {
      if (blob.size > maxPictureBytes) throw new Error("That image is larger than 25 MB. Use a smaller file.");
      const kind = await kindOf(blob, name);
      if (kind === "svg") return readSvg(name, blob);
      if (kind === "ico") return readIcon(name, blob);
      if (kind === "raster") return readRaster(name, blob);
      throw new Error("Use a PNG, JPEG, WebP, AVIF, GIF, BMP, ICO or SVG picture.");
    })();
    pictures.set(blob, pending);
    pending.catch(() => pictures.delete(blob));
  }
  return pending;
}

/**
 * The picture as the icons are drawn from it, for the design in the ZIP. People unpack that ZIP on
 * their website, and the file from the camera or the drawing program can tell who made it, and where.
 */
export async function portable({ name, blob }: Picture): Promise<Picture> {
  const { svgText, mips } = await loadPicture({ name, blob });
  const stem = name.replace(/\.[a-z0-9]+$/i, "");
  if (svgText) return { name: `${stem}.svg`, blob: new Blob([svgText], { type: "image/svg+xml" }) };
  return { name: `${stem}.png`, blob: new Blob([new Uint8Array(await canvasToPng(mips[0]))], { type: "image/png" }) };
}

/** A small original mark used by the "Try a sample" button. */
export function samplePicture(): Picture {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path fill="#ffffff" d="M70 6 20 70h32l-9 44 57-70H66z"/></svg>`;
  return { name: "sample-bolt.svg", blob: new Blob([svg], { type: "image/svg+xml" }) };
}

export interface LoadedAssets extends RenderAssets {
  /** The bundled font did not arrive: the letters are drawn with the font of this device. */
  fontFailed: boolean;
  /** Why the picture could not be read. */
  pictureError: string | null;
}

/** What has to be loaded before this look can be drawn. Looks with the same list share their assets. */
export function needsOf({ design, picture }: IconLook): readonly unknown[] {
  const { source, fontId, fontWeight, emoji, marks } = design;
  return [source, source === "text" ? fontKey(fontId, fontWeight) : "", source === "emoji" ? firstGrapheme(emoji) : "", source === "image" ? picture?.blob : null, marks.enabled];
}

export async function prepareAssets({ design, picture }: IconLook): Promise<LoadedAssets> {
  const fonts = new Map<string, Font>();
  let fontFailed = false;
  let pictureError: string | null = null;
  const load = async (fontId: string, weight: number) => {
    try {
      fonts.set(fontKey(fontId, weight), await loadFont(fontId, weight));
      return true;
    } catch {
      // Offline or blocked: the renderer falls back to the system font.
      return false;
    }
  };
  if (design.source === "text") {
    // The heaviest weight is always loaded so the simplified small design can be previewed.
    const weights = new Set([resolveWeight(design.fontId, design.fontWeight), heaviestWeight(design.fontId)]);
    fontFailed = !(await Promise.all([...weights].map((weight) => load(design.fontId, weight)))).every(Boolean);
  }
  if (design.marks.enabled && !fonts.has(markFont)) await load("inter", 900);
  let image: ImageAsset | null = null;
  if (design.source === "image" && picture) {
    try {
      image = await loadPicture(picture);
    } catch (error) {
      pictureError = error instanceof Error ? error.message : "The image could not be decoded. It may be damaged or in an unsupported format.";
    }
  }
  return { fontFailed, pictureError, fonts, image, emoji: design.source === "emoji" ? makeEmojiSprite(firstGrapheme(design.emoji)) : null };
}
