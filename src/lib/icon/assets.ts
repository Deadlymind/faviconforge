import type { Font } from "opentype.js";
import { heaviestWeight, loadFont, resolveWeight } from "./fonts";
import { firstGrapheme } from "./layout";
import { buildMips, makeEmojiSprite, type RenderAssets } from "./render";
import type { IconDesign, ImageAsset } from "./types";

export const ACCEPTED_IMAGE_TYPES = "image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg";
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

const RASTER_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

function kindOf(file: File): "svg" | "raster" | null {
  const name = file.name.toLowerCase();
  if (file.type === "image/svg+xml" || name.endsWith(".svg")) return "svg";
  if (RASTER_TYPES.has(file.type) || /\.(png|jpe?g|webp)$/.test(name)) return "raster";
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

/**
 * Parse an uploaded SVG, strip anything executable, and give the root explicit
 * pixel dimensions so every browser can rasterise it on a canvas.
 */
function normaliseSvg(source: string): { text: string; width: number; height: number } {
  const doc = new DOMParser().parseFromString(source, "image/svg+xml");
  const root = doc.documentElement;
  if (!root || root.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) {
    throw new Error("This SVG file could not be read. Check that it is a valid SVG.");
  }

  doc.querySelectorAll("script").forEach((node) => node.remove());
  doc.querySelectorAll("*").forEach((node) => {
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on")) node.removeAttribute(attr.name);
      else if ((name === "href" || name === "xlink:href") && /^\s*javascript:/i.test(attr.value)) {
        node.removeAttribute(attr.name);
      }
    }
  });

  let width = parseLength(root.getAttribute("width"));
  let height = parseLength(root.getAttribute("height"));
  const viewBox = (root.getAttribute("viewBox") ?? "")
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const hasViewBox = viewBox.length === 4 && viewBox.every(Number.isFinite) && viewBox[2] > 0 && viewBox[3] > 0;

  if (hasViewBox) {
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

  const scale = 512 / Math.max(width!, height!);
  const w = Math.max(1, Math.round(width! * scale * 100) / 100);
  const h = Math.max(1, Math.round(height! * scale * 100) / 100);
  root.setAttribute("width", String(w));
  root.setAttribute("height", String(h));
  if (!root.getAttribute("xmlns")) root.setAttribute("xmlns", "http://www.w3.org/2000/svg");

  return { text: new XMLSerializer().serializeToString(root), width: w, height: h };
}

export async function loadImageFile(file: File): Promise<ImageAsset> {
  const kind = kindOf(file);
  if (!kind) throw new Error("Use a PNG, JPEG, WebP or SVG image.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("That image is larger than 25 MB. Use a smaller file.");

  if (kind === "svg") {
    const svg = normaliseSvg(await file.text());
    // A data URL: Chromium taints the canvas for a blob-URL SVG that contains <foreignObject> (draw.io and
    // mermaid exports), and then every render failed while the ZIP kept handing out the previous icon.
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.text)}`;
    try {
      const element = await loadElement(url);
      return { name: file.name, url, element, width: svg.width, height: svg.height, isSvg: true, svgText: svg.text, mips: [] };
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const element = await loadElement(url);
    const width = element.naturalWidth;
    const height = element.naturalHeight;
    if (!width || !height) throw new Error("The image has no size. Try another file.");
    return { name: file.name, url, element, width, height, isSvg: false, mips: buildMips(element, width, height) };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export function releaseImage(asset: ImageAsset | null) {
  if (asset) URL.revokeObjectURL(asset.url);
}

/** A small original mark used by the "Try a sample" button. */
export function sampleSvgFile(): File {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path fill="#ffffff" d="M70 6 20 70h32l-9 44 57-70H66z"/></svg>`;
  return new File([svg], "sample-bolt.svg", { type: "image/svg+xml" });
}

/** Load everything the renderer needs for this design. */
export async function prepareAssets(
  design: IconDesign,
  image: ImageAsset | null,
): Promise<RenderAssets & { fontFailed: boolean }> {
  const fonts = new Map<number, Font>();
  let fontFailed = false;
  if (design.source === "text") {
    // The heaviest weight is always loaded so the simplified small design can be previewed.
    const weights = new Set<number>([resolveWeight(design.fontId, design.fontWeight), heaviestWeight(design.fontId)]);
    await Promise.all(
      Array.from(weights).map(async (weight) => {
        try {
          fonts.set(weight, await loadFont(design.fontId, weight));
        } catch {
          // Offline or blocked: the renderer falls back to the system font.
          fontFailed = true;
        }
      }),
    );
  }
  return {
    fontFailed,
    fonts,
    image: design.source === "image" ? image : null,
    emoji: design.source === "emoji" ? makeEmojiSprite(firstGrapheme(design.emoji)) : null,
  };
}
