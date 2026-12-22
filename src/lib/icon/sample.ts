// An icon file as people made them in 1999: two bitmaps with 16 colours and a mask.
import type { GivenFile } from "./inspect";

/** The 16 colours every PC had, as red, green, blue. */
const vga = [0x000000, 0x800000, 0x008000, 0x808000, 0x000080, 0x800080, 0x008080, 0xc0c0c0, 0x808080, 0xff0000, 0x00ff00, 0xffff00, 0x0000ff, 0xff00ff, 0x00ffff, 0xffffff];
const hidden = -1;

type Patch = readonly [colour: number, left: number, top: number, right: number, bottom: number];

/** A floppy disk. Every patch is painted over the ones before it. */
const disk: Record<16 | 32, readonly Patch[]> = {
  32: [
    [0, 1, 1, 30, 30],
    [4, 2, 2, 29, 29],
    [hidden, 28, 1, 30, 1],
    [hidden, 29, 2, 30, 2],
    [hidden, 30, 3, 30, 3],
    [0, 27, 1, 27, 2],
    [0, 28, 2, 28, 3],
    [0, 29, 3, 29, 4],
    [12, 2, 2, 2, 28],
    [12, 3, 2, 6, 2],
    [8, 8, 2, 23, 12],
    [7, 9, 2, 22, 11],
    [15, 9, 2, 9, 11],
    [4, 17, 4, 20, 9],
    [0, 17, 4, 17, 9],
    [0, 5, 15, 26, 29],
    [15, 6, 16, 25, 29],
    [9, 6, 16, 25, 18],
    [8, 8, 21, 23, 21],
    [8, 8, 24, 23, 24],
    [8, 8, 27, 17, 27],
    [0, 3, 26, 3, 27],
    [0, 28, 26, 28, 27],
  ],
  16: [
    [0, 0, 0, 15, 15],
    [4, 1, 1, 14, 14],
    [hidden, 15, 0, 15, 0],
    [7, 4, 1, 11, 5],
    [4, 8, 2, 9, 4],
    [15, 3, 8, 12, 14],
    [9, 3, 8, 12, 9],
    [8, 4, 11, 11, 11],
    [8, 4, 13, 9, 13],
  ],
};

export interface IndexedImage {
  size: number;
  /** Index into the palette for every pixel, top row first. -1 is see-through. */
  cells: readonly number[];
}

/** An icon file with 16 colours and a mask, as old programs wrote them. */
export function encodeOldIcon(images: readonly IndexedImage[]): Uint8Array<ArrayBuffer> {
  const row = (size: number) => Math.ceil((size * 4) / 32) * 4;
  const maskRow = (size: number) => Math.ceil(size / 32) * 4;
  const length = (size: number) => 40 + 64 + (row(size) + maskRow(size)) * size;
  const bytes = new Uint8Array(6 + 16 * images.length + images.reduce((sum, { size }) => sum + length(size), 0));
  const view = new DataView(bytes.buffer);
  view.setUint16(2, 1, true);
  view.setUint16(4, images.length, true);
  let offset = 6 + 16 * images.length;
  images.forEach(({ size, cells }, index) => {
    const entry = 6 + 16 * index;
    bytes.set([size, size, 16, 0, 1, 0, 4, 0], entry);
    view.setUint32(entry + 8, length(size), true);
    view.setUint32(entry + 12, offset, true);
    view.setUint32(offset, 40, true);
    view.setInt32(offset + 4, size, true);
    view.setInt32(offset + 8, size * 2, true);
    view.setUint16(offset + 12, 1, true);
    view.setUint16(offset + 14, 4, true);
    vga.forEach((colour, at) => view.setUint32(offset + 40 + at * 4, colour, true));
    const start = offset + 40 + 64;
    cells.forEach((cell, at) => {
      const x = at % size;
      const up = size - 1 - Math.floor(at / size);
      if (cell < 0) bytes[start + row(size) * size + up * maskRow(size) + (x >> 3)] |= 0x80 >> (x & 7);
      else bytes[start + up * row(size) + (x >> 1)] |= x & 1 ? cell : cell << 4;
    });
    offset += length(size);
  });
  return bytes;
}

function draw(size: 16 | 32): IndexedImage {
  const cells = new Array<number>(size * size).fill(hidden);
  for (const [colour, left, top, right, bottom] of disk[size]) for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) cells[y * size + x] = colour;
  return { size, cells };
}

export const oldIcon = (): GivenFile => ({ name: "homepage-1999.ico", bytes: encodeOldIcon([draw(32), draw(16)]) });
