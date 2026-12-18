import { resolveWeight } from "./fonts";
import { gradientLine, type Layout } from "./layout";
import {
  EMOJI_FONT_STACK,
  SYSTEM_FONT_STACK,
  containRect,
  measureSystemText,
  placeOutline,
  placeSystemText,
  textOutline,
  type RenderAssets,
} from "./render";
import type { IconDesign } from "./types";

const SIZE = 512;

function n(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function shapeElement(layout: Layout, attrs: string): string {
  if (layout.shape === "circle") {
    return `<circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2}"${attrs ? ` ${attrs}` : ""}/>`;
  }
  const r = layout.shape === "rounded" ? Math.min(SIZE / 2, layout.radius * SIZE) : 0;
  return `<rect width="${SIZE}" height="${SIZE}"${r > 0 ? ` rx="${n(r)}"` : ""}${attrs ? ` ${attrs}` : ""}/>`;
}

/** How a vector favicon is produced for the current design, if at all. */
export type SvgSupport =
  | { available: true; note?: string }
  | { available: false; reason: string };

export function svgSupport(design: IconDesign, assets: RenderAssets): SvgSupport {
  if (design.source === "image") {
    if (!assets.image) return { available: false, reason: "Add an image first." };
    if (!assets.image.isSvg) {
      return { available: false, reason: "A photo or PNG has no vector outline. Upload an SVG, or use text, to get favicon.svg." };
    }
    return { available: true };
  }
  if (design.source === "emoji") {
    if (!assets.emoji) return { available: false, reason: "Pick an emoji first." };
    return { available: true, note: "Drawn with each device's own emoji font, so it looks slightly different per platform." };
  }
  const text = design.text.trim();
  if (!text) return { available: false, reason: "Type a letter first." };
  const weight = resolveWeight(design.fontId, design.fontWeight);
  const font = assets.fonts.get(weight);
  if (!font || textOutline(font, `${design.fontId}-${weight}`, text)) return { available: true };
  return {
    available: true,
    note: "These characters are not in the bundled font, so the SVG uses the visitor's system font.",
  };
}

/** Build favicon.svg for the standard rendition, or null when the source has no vector form. */
export function buildSvg(design: IconDesign, layout: Layout, assets: RenderAssets): string | null {
  let content = "";

  if (design.source === "text") {
    if (!layout.text) return null;
    const font = assets.fonts.get(layout.weight);
    const outline = font ? textOutline(font, `${design.fontId}-${layout.weight}`, layout.text) : null;
    if (outline) {
      const { k, tx, ty } = placeOutline(layout, SIZE, outline);
      content = `<path fill="${esc(design.textColor)}" transform="translate(${n(tx)} ${n(ty)}) scale(${String(Math.round(k * 100000) / 100000)})" d="${outline.d}"/>`;
    } else {
      const placed = placeSystemText(layout, SIZE, measureSystemText(layout.text, layout.weight));
      if (!placed) return null;
      content = `<text x="${n(placed.x)}" y="${n(placed.y)}" font-family="${esc(SYSTEM_FONT_STACK)}" font-weight="${layout.weight}" font-size="${n(placed.fontSize)}" fill="${esc(design.textColor)}">${esc(layout.text)}</text>`;
    }
  } else if (design.source === "emoji") {
    const sprite = assets.emoji;
    if (!sprite) return null;
    const rect = containRect(layout, SIZE, sprite.w / sprite.h);
    const k = rect.w / sprite.w;
    // The sprite was drawn centred on its anchor; keep the same offset between anchor and ink.
    const inkCx = sprite.x + sprite.w / 2;
    const inkCy = sprite.y + sprite.h / 2;
    const x = layout.cx * SIZE - (inkCx - sprite.anchorX) * k;
    const y = layout.cy * SIZE - (inkCy - sprite.anchorY) * k;
    content = `<text x="${n(x)}" y="${n(y)}" text-anchor="middle" dominant-baseline="central" font-family="${esc(EMOJI_FONT_STACK)}" font-size="${n(sprite.fontSize * k)}">${esc(sprite.emoji)}</text>`;
  } else {
    const image = assets.image;
    if (!image || !image.isSvg || !image.svgText) return null;
    const rect = containRect(layout, SIZE, image.width / image.height);
    const doc = new DOMParser().parseFromString(image.svgText, "image/svg+xml");
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== "svg") return null;
    root.setAttribute("x", n(rect.x));
    root.setAttribute("y", n(rect.y));
    root.setAttribute("width", n(rect.w));
    root.setAttribute("height", n(rect.h));
    content = new XMLSerializer().serializeToString(root);
  }

  const defs: string[] = [];
  const clipped = layout.shape !== "square" || layout.border !== null;
  if (clipped) defs.push(`<clipPath id="ff-clip">${shapeElement(layout, "")}</clipPath>`);

  let background = "";
  if (layout.bg.mode === "solid") {
    background = `<rect width="${SIZE}" height="${SIZE}" fill="${esc(layout.bg.color)}"/>`;
  } else if (layout.bg.mode === "gradient") {
    const line = gradientLine(layout.bg.angle, SIZE);
    defs.push(
      `<linearGradient id="ff-bg" gradientUnits="userSpaceOnUse" x1="${n(line.x1)}" y1="${n(line.y1)}" x2="${n(line.x2)}" y2="${n(line.y2)}"><stop offset="0" stop-color="${esc(layout.bg.from)}"/><stop offset="1" stop-color="${esc(layout.bg.to)}"/></linearGradient>`,
    );
    background = `<rect width="${SIZE}" height="${SIZE}" fill="url(#ff-bg)"/>`;
  }

  const border = layout.border
    ? shapeElement(layout, `fill="none" stroke="${esc(layout.border.color)}" stroke-width="${n(layout.border.width * SIZE * 2)}"`)
    : "";

  const body = `${background}${content}${border}`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">`,
    defs.length ? `<defs>${defs.join("")}</defs>` : "",
    clipped ? `<g clip-path="url(#ff-clip)">${body}</g>` : body,
    `</svg>`,
    "",
  ].join("\n").replace(/\n\n+/g, "\n");
}
