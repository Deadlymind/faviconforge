// A picture somebody brings along becomes the mark. Whoever has not chosen any colours yet gets the
// picture as it is, not on our orange square.
import { loadPicture } from "./assets";
import { contrastRatio, rgbToHex, type Rgb } from "./color";
import { untouched } from "./pixels";
import { presets, wears } from "./presets";
import { createCanvas, canvasImageData, context } from "./render";
import type { IconDesign, ImageAsset, Picture, Work } from "./types";

const side = 32;

interface Glance {
  /** The colour of the edge, when the picture reaches all four corners. */
  edge: string | null;
  /** The mark would be lost on a light tab. */
  pale: boolean;
}

/** A quick look at a picture: does it bring its own background, and would it be seen without one? */
export function glance(data: ArrayLike<number>, size: number): Glance {
  const at = (cell: number): Rgb => [data[cell * 4], data[cell * 4 + 1], data[cell * 4 + 2]];
  const corners = [0, size - 1, size * (size - 1), size * size - 1];
  const full = corners.every((cell) => data[cell * 4 + 3] > 250);
  let solid = 0;
  let faint = 0;
  for (let cell = 0; cell < size * size; cell++) {
    if (data[cell * 4 + 3] < 128) continue;
    solid++;
    if (contrastRatio(at(cell), [255, 255, 255]) < 1.6) faint++;
  }
  const middle = corners.map(at).reduce<Rgb>((sum, colour) => [sum[0] + colour[0] / 4, sum[1] + colour[1] / 4, sum[2] + colour[2] / 4], [0, 0, 0]);
  return { edge: full ? rgbToHex(middle) : null, pale: !full && solid > 0 && faint / solid > 0.7 };
}

function drawn({ element, mips, width, height }: ImageAsset): Uint8ClampedArray {
  const canvas = createCanvas(side);
  const picture = element ?? mips.at(-1);
  if (picture) {
    const k = side / Math.max(width, height);
    context(canvas).drawImage(picture, (side - width * k) / 2, (side - height * k) / 2, width * k, height * k);
  }
  return canvasImageData(canvas).data;
}

/** The place and the ground for a new picture. */
export function groundFor({ edge, pale }: Glance, design: IconDesign): Partial<IconDesign> {
  const chosen = design.source === "image" || !wears(design, presets[0]);
  if (chosen || pale) return {};
  // Phones cut such a picture into a shape and show what is behind it: that is the colour of its edge.
  if (edge) return { bgMode: "solid", bgColor: edge, bgColor2: edge, scale: 100, offsetX: 0, offsetY: 0 };
  return { bgMode: "transparent", shape: "square", scale: 100, offsetX: 0, offsetY: 0 };
}

/** The work with this picture as its mark. Throws with a sentence for people when it cannot be read. */
export async function bringPicture(picture: Picture): Promise<(work: Work) => Work> {
  const look = glance(drawn(await loadPicture(picture)), side);
  return (work) => ({
    ...work,
    picture,
    // Pixels painted over the old mark mean nothing on the new one.
    touches: { 16: untouched, 32: untouched },
    design: { ...work.design, ...groundFor(look, work.design), source: "image" },
  });
}
