export type Rgb = [number, number, number];

/** Normalise "#abc", "abc" or "#aabbcc" to "#aabbcc"; null when it is not a hex colour. */
export function normalizeHex(value: string): string | null {
  const match = /^\s*#?([0-9a-f]{3}|[0-9a-f]{6})\s*$/i.exec(value);
  if (!match) return null;
  let hex = match[1].toLowerCase();
  if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
  return `#${hex}`;
}

export function hexToRgb(value: string): Rgb {
  const hex = normalizeHex(value) ?? "#000000";
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

export const rgbToHex = (rgb: readonly number[]): string => `#${rgb.slice(0, 3).map((part) => Math.round(part).toString(16).padStart(2, "0")).join("")}`;

export function mixRgb(a: Rgb, b: Rgb, t = 0.5): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function channel(value: number) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance([r, g, b]: Rgb) {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio, 1 (identical) to 21 (black on white). */
export function contrastRatio(a: Rgb, b: Rgb) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** A second colour for a gradient that starts with this one: lighter than a dark colour, darker than a light one. */
export function partnerOf(color: string): string {
  const rgb = hexToRgb(color);
  return rgbToHex(mixRgb(rgb, luminance(rgb) > 0.4 ? [26, 33, 48] : [255, 255, 255], 0.3));
}

/** Black or white, whichever is easier to read on this colour. */
export const readableOn = (color: string): string => (contrastRatio(hexToRgb(color), [0, 0, 0]) >= contrastRatio(hexToRgb(color), [255, 255, 255]) ? "#000000" : "#ffffff");
