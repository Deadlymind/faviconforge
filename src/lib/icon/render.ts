import type { Font } from "opentype.js";
import { picture } from "@/kit/picture";
import { readableOn } from "./color";
import { cover } from "./corners";
import { fontCovers, fontKey } from "./fonts";
import { gradientLine, type Layout } from "./layout";
import { letterFrom, markLetter, markPaths } from "./marks";
import type { IconDesign, ImageAsset, MarkShape, SiteMark } from "./types";

export const SYSTEM_FONT_STACK = `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`;
export const EMOJI_FONT_STACK = `"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif`;

/** A tightly measured rendering of an emoji, reused for every size. */
interface EmojiSprite {
  emoji: string;
  canvas: HTMLCanvasElement;
  /** Ink bounding box inside `canvas`. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Font size and anchor the emoji was drawn with (text-align centre, middle baseline). */
  fontSize: number;
  anchorX: number;
  anchorY: number;
}

export interface RenderAssets {
  /** Loaded fonts, by `fontKey`. */
  fonts: ReadonlyMap<string, Font>;
  image: ImageAsset | null;
  emoji: EmojiSprite | null;
}

/** The font of the letters on the marks for test sites. */
export const markFont = fontKey("inter", 900);

export function createCanvas(width: number, height = width): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function context(canvas: HTMLCanvasElement, willRead = false): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d", willRead ? { willReadFrequently: true } : undefined);
  if (!ctx) throw new Error("Canvas is not available in this browser");
  return ctx;
}

/* ------------------------------------------------------------------ shape */

/** The radius of the corners in pixels. A circle is all corner. */
const cornerOf = (size: number, { shape, radius }: Layout): number => (shape === "circle" ? size / 2 : shape === "rounded" ? Math.min(size / 2, Math.max(0, radius * size)) : 0);

function shapePath(size: number, r: number): Path2D {
  const path = new Path2D();
  if (r <= 0) {
    path.rect(0, 0, size, size);
    return path;
  }
  path.moveTo(r, 0);
  path.arcTo(size, 0, size, size, r);
  path.arcTo(size, size, 0, size, r);
  path.arcTo(0, size, 0, 0, r);
  path.arcTo(0, 0, size, 0, r);
  path.closePath();
  return path;
}

/** Up to this size the corners are counted pixel by pixel. */
const mostCounted = 48;

/** Takes away what lies outside the round corners. */
function cutCorners(ctx: CanvasRenderingContext2D, size: number, radius: number): void {
  const mask = new ImageData(size, size);
  cover(size, radius).forEach((share, at) => {
    mask.data[at * 4 + 3] = share;
  });
  const beside = context(createCanvas(size));
  beside.putImageData(mask, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(beside.canvas, 0, 0);
  ctx.restore();
}

/* ------------------------------------------------------------------- text */

interface TextOutline {
  /** SVG path data at a font size of 1000 units, baseline at y = 0. */
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const outlineCache = new Map<string, TextOutline | null>();

/** Outline of `text` in `font`, or null when the font lacks a glyph (or the text is empty). */
function textOutline(font: Font, key: string, text: string): TextOutline | null {
  const cacheKey = `${key}\u0000${text}`;
  const cached = outlineCache.get(cacheKey);
  if (cached !== undefined) return cached;
  let outline: TextOutline | null = null;
  if (text && fontCovers(font, text)) {
    const path = font.getPath(text, 0, 0, 1000);
    const box = path.getBoundingBox();
    if (box.x2 > box.x1 && box.y2 > box.y1) {
      outline = { d: path.toPathData(1), x1: box.x1, y1: box.y1, x2: box.x2, y2: box.y2 };
    }
  }
  if (outlineCache.size > 200) outlineCache.clear();
  outlineCache.set(cacheKey, outline);
  return outline;
}

/** The letters of this layout as an outline, or null when the bundled font does not have them. */
export function letterOutline(layout: Layout, design: IconDesign, assets: RenderAssets): TextOutline | null {
  const key = fontKey(design.fontId, layout.weight);
  const font = assets.fonts.get(key);
  return font ? textOutline(font, key, layout.text) : null;
}

interface TextMetricsBox {
  left: number;
  right: number;
  ascent: number;
  descent: number;
}

let measureCtx: CanvasRenderingContext2D | null = null;

/** Ink box of `text` drawn with a CSS font at 100 px, relative to the text origin. */
export function measureSystemText(text: string, weight: number, family = SYSTEM_FONT_STACK): TextMetricsBox {
  if (!measureCtx) measureCtx = context(createCanvas(8));
  measureCtx.font = `${weight} 100px ${family}`;
  measureCtx.textAlign = "left";
  measureCtx.textBaseline = "alphabetic";
  const m = measureCtx.measureText(text);
  return {
    left: m.actualBoundingBoxLeft,
    right: m.actualBoundingBoxRight,
    ascent: m.actualBoundingBoxAscent,
    descent: m.actualBoundingBoxDescent,
  };
}

/** Where to put a system-font text so its ink box is centred in the content box. */
export function placeSystemText(layout: Layout, size: number, metrics: TextMetricsBox) {
  const w = metrics.left + metrics.right;
  const h = metrics.ascent + metrics.descent;
  if (w <= 0 || h <= 0) return null;
  const k = Math.min((layout.box * size) / w, (layout.box * size) / h);
  return {
    fontSize: 100 * k,
    x: layout.cx * size - (k * (metrics.right - metrics.left)) / 2,
    y: layout.cy * size + (k * (metrics.ascent - metrics.descent)) / 2,
  };
}

/** Transform that fits an outline into the content box. */
export function placeOutline(layout: Layout, size: number, outline: TextOutline) {
  const w = outline.x2 - outline.x1;
  const h = outline.y2 - outline.y1;
  const k = Math.min((layout.box * size) / w, (layout.box * size) / h);
  return {
    k,
    tx: layout.cx * size - (k * (outline.x1 + outline.x2)) / 2,
    ty: layout.cy * size - (k * (outline.y1 + outline.y2)) / 2,
  };
}

/* ------------------------------------------------------------------ emoji */

const spriteCache = new Map<string, EmojiSprite | null>();

export function makeEmojiSprite(emoji: string): EmojiSprite | null {
  const cached = spriteCache.get(emoji);
  if (cached !== undefined) return cached;
  let sprite: EmojiSprite | null = null;
  if (emoji) {
    const dim = 448;
    // Drawn on the alphabetic baseline, as the <text> of favicon.svg is: "middle" here and "central" there are
    // not the same line for an emoji font, and the SVG icon sat about 8% too low.
    const anchorY = Math.round(dim * 0.7);
    const canvas = createCanvas(dim);
    const ctx = context(canvas, true);
    const fontOf = (size: number) => `${size}px ${EMOJI_FONT_STACK}`;
    ctx.font = fontOf(256);
    // An emoji made of several parts is one picture only where the device knows it. Elsewhere its parts stand side by side.
    const fontSize = Math.min(256, Math.floor((256 * 0.94 * dim) / Math.max(1, ctx.measureText(emoji).width)));
    ctx.font = fontOf(fontSize);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#000000";
    ctx.fillText(emoji, dim / 2, anchorY);
    const { data } = ctx.getImageData(0, 0, dim, dim);
    let minX = dim;
    let minY = dim;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < dim; y++) {
      for (let x = 0; x < dim; x++) {
        if (data[(y * dim + x) * 4 + 3] > 8) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX >= minX && maxY >= minY) {
      sprite = {
        emoji,
        canvas,
        x: minX,
        y: minY,
        w: maxX - minX + 1,
        h: maxY - minY + 1,
        fontSize,
        anchorX: dim / 2,
        anchorY,
      };
    }
  }
  if (spriteCache.size > 60) spriteCache.clear();
  spriteCache.set(emoji, sprite);
  return sprite;
}

/* ------------------------------------------------------------------ image */

/** Halve a raster image repeatedly so small sizes can be drawn without aliasing. */
export function buildMips(image: CanvasImageSource, width: number, height: number): HTMLCanvasElement[] {
  const mips: HTMLCanvasElement[] = [];
  const maxSide = 1024;
  const first = Math.min(1, maxSide / Math.max(width, height));
  let w = Math.max(1, Math.round(width * first));
  let h = Math.max(1, Math.round(height * first));
  let source: CanvasImageSource = image;
  for (;;) {
    const canvas = createCanvas(w, h);
    const ctx = context(canvas);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, w, h);
    mips.push(canvas);
    if (Math.max(w, h) <= 24) break;
    source = canvas;
    w = Math.max(1, Math.round(w / 2));
    h = Math.max(1, Math.round(h / 2));
  }
  return mips;
}

function pickImageSource(assets: RenderAssets, targetWidth: number): CanvasImageSource | null {
  const image = assets.image;
  if (!image) return null;
  if (image.isSvg || image.mips.length === 0) return image.element;
  let chosen = image.mips[0];
  for (const mip of image.mips) {
    if (mip.width >= targetWidth) chosen = mip;
    else break;
  }
  return chosen;
}

/** Rectangle (in px) an image of the given aspect occupies inside the content box. */
export function containRect(layout: Layout, size: number, aspect: number) {
  const box = layout.box * size;
  const w = aspect >= 1 ? box : box * aspect;
  const h = aspect >= 1 ? box / aspect : box;
  return { x: layout.cx * size - w / 2, y: layout.cy * size - h / 2, w, h };
}

/* ------------------------------------------------------------------- draw */

function fillBackground(ctx: CanvasRenderingContext2D, size: number, layout: Layout) {
  if (layout.bg.mode === "transparent") return;
  if (layout.bg.mode === "solid") {
    ctx.fillStyle = layout.bg.color;
  } else {
    const line = gradientLine(layout.bg.angle, size);
    const gradient = ctx.createLinearGradient(line.x1, line.y1, line.x2, line.y2);
    gradient.addColorStop(0, layout.bg.from);
    gradient.addColorStop(1, layout.bg.to);
    ctx.fillStyle = gradient;
  }
  ctx.fillRect(0, 0, size, size);
}

function drawContent(
  ctx: CanvasRenderingContext2D,
  size: number,
  layout: Layout,
  design: IconDesign,
  assets: RenderAssets,
) {
  if (design.source === "text") {
    if (!layout.text) return;
    const outline = letterOutline(layout, design, assets);
    ctx.fillStyle = design.textColor;
    if (outline) {
      const { k, tx, ty } = placeOutline(layout, size, outline);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(k, k);
      ctx.fill(new Path2D(outline.d));
      ctx.restore();
      return;
    }
    // No outline (a script the bundled font does not cover): use the system font.
    const placed = placeSystemText(layout, size, measureSystemText(layout.text, layout.weight));
    if (!placed) return;
    ctx.font = `${layout.weight} ${placed.fontSize}px ${SYSTEM_FONT_STACK}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(layout.text, placed.x, placed.y);
    return;
  }

  if (design.source === "emoji") {
    const sprite = assets.emoji;
    if (!sprite) return;
    const rect = containRect(layout, size, sprite.w / sprite.h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(sprite.canvas, sprite.x, sprite.y, sprite.w, sprite.h, rect.x, rect.y, rect.w, rect.h);
    return;
  }

  const image = assets.image;
  if (!image) return;
  const rect = containRect(layout, size, image.width / image.height);
  const source = pickImageSource(assets, rect.w);
  if (!source) return;
  // A picture in one colour is painted beside the icon, so that only its own pixels take the colour.
  const beside = design.tint ? context(createCanvas(size)) : null;
  const target = beside ?? ctx;
  target.imageSmoothingEnabled = true;
  target.imageSmoothingQuality = "high";
  target.drawImage(source, rect.x, rect.y, rect.w, rect.h);
  if (!beside) return;
  beside.globalCompositeOperation = "source-in";
  beside.fillStyle = design.textColor;
  beside.fillRect(0, 0, size, size);
  ctx.drawImage(beside.canvas, 0, 0);
}

interface DrawOptions {
  /** Draw only the content: no background, border or shape clipping. */
  contentOnly?: boolean;
  /** The content, drawn before: it is used instead of drawing it again. */
  content?: HTMLCanvasElement;
}

function drawIcon(
  ctx: CanvasRenderingContext2D,
  size: number,
  layout: Layout,
  design: IconDesign,
  assets: RenderAssets,
  options: DrawOptions = {},
) {
  ctx.clearRect(0, 0, size, size);
  if (options.contentOnly) {
    drawContent(ctx, size, layout, design, assets);
    return;
  }
  const corner = cornerOf(size, layout);
  const path = shapePath(size, corner);
  const counted = corner > 0 && size <= mostCounted;
  ctx.save();
  if (!counted) ctx.clip(path);
  fillBackground(ctx, size, layout);
  if (options.content) ctx.drawImage(options.content, 0, 0);
  else drawContent(ctx, size, layout, design, assets);
  if (layout.border) {
    // Stroking at double width leaves a border entirely inside the shape, once the outer half is cut off.
    ctx.lineWidth = layout.border.width * size * 2;
    ctx.strokeStyle = layout.border.color;
    ctx.stroke(path);
  }
  ctx.restore();
  if (counted) cutCorners(ctx, size, corner);
}

export function renderIcon(
  size: number,
  layout: Layout,
  design: IconDesign,
  assets: RenderAssets,
  options: DrawOptions = {},
): HTMLCanvasElement {
  const canvas = createCanvas(size);
  drawIcon(context(canvas, true), size, layout, design, assets, options);
  return canvas;
}

export function canvasImageData(canvas: HTMLCanvasElement): ImageData {
  return context(canvas, true).getImageData(0, 0, canvas.width, canvas.height);
}

export async function canvasToPng(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Uint8Array(await (await picture(canvas)).arrayBuffer());
}

/* ------------------------------------------------------------------ marks */

/** Where the letters of a mark go, on a grid of 16 × 16. */
export function placeMarkLetters(shape: MarkShape, letters: string, font: Font) {
  const outline = textOutline(font, markFont, letters.trim());
  if (!outline) return null;
  const { x, y, box } = markLetter[shape];
  const w = outline.x2 - outline.x1;
  const h = outline.y2 - outline.y1;
  const k = Math.min((shape === "bar" ? 13 : box) / w, box / h);
  return { d: outline.d, k, tx: x - (k * (outline.x1 + outline.x2)) / 2, ty: y - (k * (outline.y1 + outline.y2)) / 2 };
}

/** Puts the mark of a test site over a finished icon. */
export function drawMark(canvas: HTMLCanvasElement, layout: Layout, shape: MarkShape, mark: SiteMark, assets: RenderAssets): void {
  const size = canvas.width;
  const ctx = context(canvas, true);
  ctx.save();
  // On a circle the corner would hardly show, and a dot always sticks out.
  if (shape === "bar" || (shape === "corner" && layout.shape !== "circle")) ctx.clip(shapePath(size, cornerOf(size, layout)));
  ctx.scale(size / 16, size / 16);
  ctx.fillStyle = mark.color;
  ctx.fill(new Path2D(markPaths[shape]));
  const font = size >= letterFrom ? assets.fonts.get(markFont) : undefined;
  const placed = font ? placeMarkLetters(shape, mark.letter, font) : null;
  if (placed) {
    ctx.translate(placed.tx, placed.ty);
    ctx.scale(placed.k, placed.k);
    ctx.fillStyle = readableOn(mark.color);
    ctx.fill(new Path2D(placed.d));
  }
  ctx.restore();
}
