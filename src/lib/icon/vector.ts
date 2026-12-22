// The mark of an icon as SVG markup: what it is, and where it goes, kept apart. Versions that only
// differ in the place can then share one drawing.
import type { Layout } from "./layout";
import { EMOJI_FONT_STACK, SYSTEM_FONT_STACK, containRect, letterOutline, measureSystemText, placeOutline, placeSystemText, type RenderAssets } from "./render";
import type { IconDesign } from "./types";

export interface Placed {
  /** Two marks with the same key are the same drawing. */
  key: string;
  markup: string;
  at: { k: number; x: number; y: number };
}

const esc = (value: string): string => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function contentOf(layout: Layout, design: IconDesign, assets: RenderAssets, size: number): Placed | null {
  if (design.source === "text") {
    if (!layout.text) return null;
    const key = `${layout.weight} ${layout.text}`;
    const outline = letterOutline(layout, design, assets);
    if (outline) {
      const { k, tx, ty } = placeOutline(layout, size, outline);
      return { key, markup: `<path d="${outline.d}"/>`, at: { k, x: tx, y: ty } };
    }
    const placed = placeSystemText(layout, size, measureSystemText(layout.text, layout.weight));
    if (!placed) return null;
    return { key, markup: `<text font-family="${esc(SYSTEM_FONT_STACK)}" font-weight="${layout.weight}" font-size="100">${esc(layout.text)}</text>`, at: { k: placed.fontSize / 100, x: placed.x, y: placed.y } };
  }

  if (design.source === "emoji") {
    const sprite = assets.emoji;
    if (!sprite) return null;
    const rect = containRect(layout, size, sprite.w / sprite.h);
    const k = rect.w / sprite.w;
    // The sprite was drawn around its anchor; keep the same distance between anchor and ink.
    const x = layout.cx * size - (sprite.x + sprite.w / 2 - sprite.anchorX) * k;
    const y = layout.cy * size - (sprite.y + sprite.h / 2 - sprite.anchorY) * k;
    return { key: sprite.emoji, markup: `<text text-anchor="middle" font-family="${esc(EMOJI_FONT_STACK)}" font-size="${sprite.fontSize}">${esc(sprite.emoji)}</text>`, at: { k, x, y } };
  }

  const image = assets.image;
  if (!image?.svgText) return null;
  const rect = containRect(layout, size, image.width / image.height);
  // Its first line may be an XML declaration, which is not allowed inside another file.
  return { key: "picture", markup: image.svgText.replace(/^\s*<\?xml[^>]*\?>\s*/, ""), at: { k: rect.w / image.width, x: rect.x, y: rect.y } };
}
