import { heaviestWeight, resolveWeight } from "./fonts";
import type { IconDesign, ShapeKind, Variant } from "./types";

export type ResolvedBackground =
  | { mode: "transparent" }
  | { mode: "solid"; color: string }
  | { mode: "gradient"; from: string; to: string; angle: number };

/** Everything needed to draw one rendition, in fractions of the icon size. */
export interface Layout {
  shape: ShapeKind;
  /** Corner radius, 0-0.5. Only meaningful for the rounded shape. */
  radius: number;
  bg: ResolvedBackground;
  /** Side of the square the content is fitted into. */
  box: number;
  cx: number;
  cy: number;
  border: { width: number; color: string } | null;
  text: string;
  weight: number;
}

/** Radius of the maskable safe zone (a centred circle), as a fraction of the icon size. */
export const MASKABLE_SAFE_RADIUS = 0.4;

export function firstGrapheme(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    for (const part of segmenter.segment(trimmed)) return part.segment;
  }
  return Array.from(trimmed)[0] ?? "";
}

export function countGraphemes(value: string): number {
  const trimmed = value.trim();
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    let n = 0;
    for (const part of segmenter.segment(trimmed)) if (part.segment.trim()) n++;
    return n;
  }
  return Array.from(trimmed.replace(/\s/g, "")).length;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** How much of the tile the content may fill once padding is removed. */
function filledBox(design: IconDesign): number {
  // Only a square tile can be filled to the edge: a circle or rounded shape still clips, also with no background.
  if (design.bgMode === "transparent" && design.borderWidth === 0 && design.shape === "square") return 1;
  if (design.shape === "circle") return 0.72;
  if (design.shape === "rounded") return 0.92 - (clamp(design.radius, 0, 50) / 100) * 0.4;
  return 0.92;
}

export function resolveLayout(design: IconDesign, variant: Variant): Layout {
  const bg: ResolvedBackground =
    design.bgMode === "solid"
      ? { mode: "solid", color: design.bgColor }
      : design.bgMode === "gradient"
        ? { mode: "gradient", from: design.bgColor, to: design.bgColor2, angle: design.gradientAngle }
        : { mode: "transparent" };

  const layout: Layout = {
    shape: design.shape,
    radius: design.shape === "rounded" ? clamp(design.radius, 0, 50) / 100 : 0,
    bg,
    box: clamp(design.scale, 5, 200) / 100,
    cx: 0.5 + design.offsetX / 100,
    cy: 0.5 + design.offsetY / 100,
    border: design.borderWidth > 0 ? { width: design.borderWidth / 100, color: design.borderColor } : null,
    text: design.text.trim(),
    weight: resolveWeight(design.fontId, design.fontWeight),
  };

  if (variant === "small" && design.small.enabled) {
    const s = design.small;
    if (design.source === "text") {
      if (s.firstLetter) layout.text = firstGrapheme(design.text);
      if (s.bolder) layout.weight = heaviestWeight(design.fontId);
    }
    if (s.noBorder) layout.border = null;
    if (s.noPadding) {
      const hasBorder = layout.border !== null;
      const fill = filledBox(design) - (hasBorder ? design.borderWidth / 50 : 0);
      layout.box = Math.max(layout.box, fill);
      layout.cx = 0.5;
      layout.cy = 0.5;
    }
  }

  if (variant === "apple" || variant === "maskable") {
    layout.shape = "square";
    layout.radius = 0;
    layout.border = null;
    if (layout.bg.mode === "transparent") layout.bg = { mode: "solid", color: "#ffffff" };
  }

  if (variant === "maskable") {
    // Keep the content inside the safe zone: a square whose side is 56.5% of the
    // icon has its corners just inside the 80% circle (0.565 × √2 ÷ 2 = 0.3995).
    layout.box = Math.min(layout.box * 0.8, 0.565);
    // Shorten the offset so the whole box stays inside the safe circle.
    const reach = Math.max(0, MASKABLE_SAFE_RADIUS - (layout.box * Math.SQRT2) / 2);
    const dx = (design.offsetX / 100) * 0.8;
    const dy = (design.offsetY / 100) * 0.8;
    const far = Math.hypot(dx, dy);
    const fit = far > reach ? reach / far : 1;
    layout.cx = 0.5 + dx * fit;
    layout.cy = 0.5 + dy * fit;
  }

  return layout;
}

/** End points of a CSS-style linear gradient across a square of side `size`. */
export function gradientLine(angle: number, size: number) {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dy = -Math.cos(rad);
  const half = (Math.abs(dx) + Math.abs(dy)) * (size / 2);
  const c = size / 2;
  return { x1: c - dx * half, y1: c - dy * half, x2: c + dx * half, y2: c + dy * half };
}
