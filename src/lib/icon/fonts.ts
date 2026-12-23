import type { Font } from "opentype.js";

interface FontChoice {
  id: string;
  label: string;
  /** Short description shown in the picker. */
  style: string;
  weights: { value: number; label: string }[];
}

/**
 * Fonts are bundled as WOFF files in `public/fonts` (Latin subsets, open licences:
 * see LICENSE.txt there) and parsed with opentype.js, so letters are drawn as
 * outlines. That keeps PNG, ICO and SVG output identical and needs no font on the
 * visitor's device.
 */
export const fontChoices: FontChoice[] = [
  {
    id: "inter",
    label: "Inter",
    style: "Neutral sans",
    weights: [
      { value: 400, label: "Regular" },
      { value: 700, label: "Bold" },
      { value: 900, label: "Black" },
    ],
  },
  {
    id: "poppins",
    label: "Poppins",
    style: "Geometric sans",
    weights: [
      { value: 400, label: "Regular" },
      { value: 700, label: "Bold" },
      { value: 900, label: "Black" },
    ],
  },
  {
    id: "playfair-display",
    label: "Playfair Display",
    style: "High-contrast serif",
    weights: [
      { value: 400, label: "Regular" },
      { value: 700, label: "Bold" },
      { value: 900, label: "Black" },
    ],
  },
  {
    id: "roboto-slab",
    label: "Roboto Slab",
    style: "Slab serif",
    weights: [
      { value: 400, label: "Regular" },
      { value: 700, label: "Bold" },
      { value: 900, label: "Black" },
    ],
  },
  {
    id: "jetbrains-mono",
    label: "JetBrains Mono",
    style: "Monospace",
    weights: [
      { value: 400, label: "Regular" },
      { value: 700, label: "Bold" },
      { value: 800, label: "Extra bold" },
    ],
  },
  {
    id: "bebas-neue",
    label: "Bebas Neue",
    style: "Condensed capitals",
    weights: [{ value: 400, label: "Regular" }],
  },
  {
    id: "pacifico",
    label: "Pacifico",
    style: "Brush script",
    weights: [{ value: 400, label: "Regular" }],
  },
];

export function getFontChoice(id: string): FontChoice {
  return fontChoices.find((f) => f.id === id) ?? fontChoices[0];
}

/** The closest weight the font actually ships. */
export function resolveWeight(fontId: string, weight: number): number {
  const choice = getFontChoice(fontId);
  let best = choice.weights[0].value;
  for (const w of choice.weights) {
    if (Math.abs(w.value - weight) < Math.abs(best - weight)) best = w.value;
  }
  return best;
}

export function heaviestWeight(fontId: string): number {
  return Math.max(...getFontChoice(fontId).weights.map((w) => w.value));
}

export const fontKey = (fontId: string, weight: number): string => `${getFontChoice(fontId).id}-${resolveWeight(fontId, weight)}`;

const cache = new Map<string, Promise<Font>>();

export function loadFont(fontId: string, weight: number): Promise<Font> {
  const choice = getFontChoice(fontId);
  const w = resolveWeight(choice.id, weight);
  const key = fontKey(fontId, weight);
  let pending = cache.get(key);
  if (!pending) {
    pending = (async () => {
      const [{ parse }, response] = await Promise.all([
        import("opentype.js"),
        // The classic design has files of the same names. The server is told which ones are meant.
        fetch(`/fonts/${choice.id}-latin-${w}-normal.woff?look=new`, { credentials: "omit" }),
      ]);
      if (!response.ok) throw new Error(`Could not load the ${choice.label} font`);
      return parse(await response.arrayBuffer());
    })();
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
  }
  return pending;
}

/** True when every character of `text` has an outline in the font. */
export function fontCovers(font: Font, text: string): boolean {
  for (const ch of text) {
    if (ch.trim() === "") continue;
    if (font.charToGlyphIndex(ch) === 0) return false;
  }
  return true;
}
