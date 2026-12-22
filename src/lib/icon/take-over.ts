// Two ways to turn finished pixels into a design again: the small picture somebody painted becomes the
// mark of every size, and an old icon file becomes the start of a new set.
import { groundAt } from "./analyze";
import { pixelAt, runsOf, cssColour, unpacked, untouched, type Touches } from "./pixels";
import type { Sheet } from "./sheet";
import { defaultDesign, type IconDesign, type Work } from "./types";
import { emptyWork } from "./work";

const near = ([r, g, b]: readonly number[], [r2, g2, b2]: readonly number[]): boolean => Math.abs(r - r2) + Math.abs(g - g2) + Math.abs(b - b2) < 14;

/** An SVG of whole pixels, cut to the part from `left`, `top` that is `side` wide. */
export const pixelSvg = (data: ArrayLike<number>, size: number, left = 0, top = 0, side = size): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${side} ${side}" width="${side * 32}" height="${side * 32}" shape-rendering="crispEdges">${runsOf(data, size)
    .map(({ colour, d }) => `<path fill="${cssColour(colour)}" d="${d}"/>`)
    .join("")}</svg>`;

/**
 * The mark in the small picture, without the background of the design, in the place it has there.
 * Null when nothing but background is left.
 */
export function markFromPixels(data: Uint8ClampedArray, size: number, sheet: Sheet): { svg: string; place: Pick<IconDesign, "scale" | "offsetX" | "offsetY"> } | null {
  const layout = sheet.layout("tab", 16);
  const mark = data.slice();
  let [left, top, right, bottom] = [size, size, -1, -1];
  for (let cell = 0; cell < size * size; cell++) {
    const [x, y] = [cell % size, Math.floor(cell / size)];
    // The background is worked out for 16 × 16 cells; larger pictures look up the cell they lie in.
    const behind = groundAt(layout, Math.floor((y * 16) / size) * 16 + Math.floor((x * 16) / size));
    const colour = unpacked(pixelAt(data, cell));
    if (colour[3] < 8 || (behind && near(colour, behind))) {
      mark.fill(0, cell * 4, cell * 4 + 4);
      continue;
    }
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (right < 0) return null;
  // A square around the mark. Its middle is a whole pixel or the line between two, so the pixels keep their places.
  const side = Math.max(right - left, bottom - top) + 1;
  const x = left - Math.floor((side - (right - left + 1)) / 2);
  const y = top - Math.floor((side - (bottom - top + 1)) / 2);
  const part = (value: number) => Math.round((value / size) * 1_000_000) / 10_000;
  return { svg: pixelSvg(mark, size, x, y, side), place: { scale: part(side), offsetX: part(x + side / 2 - size / 2), offsetY: part(y + side / 2 - size / 2) } };
}

/** Every pixel of a picture as if it had been painted by hand. */
export const asTouches = (data: ArrayLike<number>, size: number): Touches => Array.from({ length: size * size }, (_, cell) => pixelAt(data, cell));


export interface Taken {
  /** The largest picture of the old file. */
  name: string;
  blob: Blob;
  /** The small pictures, pixel for pixel. */
  small: Partial<Record<16 | 32, ArrayLike<number>>>;
  /** The colour of its edge, when it has a background of its own. Phones show it around the picture. */
  edge: string | null;
}

/** A new set that begins with the pictures of an old one. */
export function workFrom({ name, blob, small, edge }: Taken): Work {
  const touches = (size: 16 | 32): Touches => {
    const data = small[size];
    return data ? asTouches(data, size) : untouched;
  };
  return {
    ...emptyWork,
    design: { ...defaultDesign, source: "image", bgMode: edge ? "solid" : "transparent", bgColor: edge ?? "#ffffff", bgColor2: edge ?? "#ffffff", shape: "square", scale: 100 },
    picture: { name, blob },
    touches: { 16: touches(16), 32: touches(32) },
  };
}
