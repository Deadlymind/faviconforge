// Pixels painted by hand. They lie over the drawn icon, one entry per pixel: whatever was not
// touched keeps following the design when its colours or letters change.

/** 0xRRGGBBAA, or null where nothing was painted. 0 is a see-through pixel. */
export type Touch = number | null;
/** Row by row. An empty list means that nothing was painted at all. */
export type Touches = readonly Touch[];

export const untouched: Touches = [];
export const seeThrough: Touch = 0;

export const packed = (r: number, g: number, b: number, a = 255): number => ((r << 24) | (g << 16) | (b << 8) | a) >>> 0;
export const unpacked = (value: number): [number, number, number, number] => [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
export const packedHex = (hex: string): number => ((parseInt(hex.slice(1, 7), 16) << 8) | 255) >>> 0;
export const pixelAt = (data: ArrayLike<number>, cell: number): number => packed(data[cell * 4], data[cell * 4 + 1], data[cell * 4 + 2], data[cell * 4 + 3]);

export const countTouched = (touches: Touches): number => touches.reduce<number>((sum, touch) => (touch === null ? sum : sum + 1), 0);

/** Puts one colour (or null, to give the pixels back to the design) on some cells. */
export function paint(touches: Touches, size: number, cells: readonly number[], value: Touch): Touches {
  const before: Touches = touches.length ? touches : new Array<Touch>(size * size).fill(null);
  if (cells.every((cell) => before[cell] === value)) return touches;
  const next = before.slice();
  for (const cell of cells) if (cell >= 0 && cell < next.length) next[cell] = value;
  return next.every((touch) => touch === null) ? untouched : next;
}

/** The drawn icon with the painted pixels on top. */
export function overlay(data: Uint8ClampedArray<ArrayBuffer>, touches: Touches): Uint8ClampedArray<ArrayBuffer> {
  if (!touches.length) return data;
  const out = data.slice();
  touches.forEach((touch, cell) => {
    if (touch !== null) out.set(unpacked(touch), cell * 4);
  });
  return out;
}

/** Every cell between two cells, so that a fast stroke has no holes. The first one is included. */
export function line(from: number, to: number, size: number): number[] {
  let x = from % size;
  let y = Math.floor(from / size);
  const endX = to % size;
  const endY = Math.floor(to / size);
  const across = Math.abs(endX - x);
  const down = -Math.abs(endY - y);
  const stepX = x < endX ? 1 : -1;
  const stepY = y < endY ? 1 : -1;
  const cells: number[] = [];
  let error = across + down;
  for (;;) {
    cells.push(y * size + x);
    if (x === endX && y === endY) return cells;
    const twice = 2 * error;
    if (twice >= down) {
      error += down;
      x += stepX;
    }
    if (twice <= across) {
      error += across;
      y += stepY;
    }
  }
}

export interface Mirror {
  /** Left and right halves are painted together. */
  x: boolean;
  /** Top and bottom halves are painted together. */
  y: boolean;
}

export function mirrored(cells: readonly number[], size: number, { x, y }: Mirror): number[] {
  const all = new Set(cells);
  if (x) for (const cell of [...all]) all.add(Math.floor(cell / size) * size + (size - 1 - (cell % size)));
  if (y) for (const cell of [...all]) all.add((size - 1 - Math.floor(cell / size)) * size + (cell % size));
  return [...all];
}

/** The connected cells that have exactly the colour of the first one. */
export function area(data: ArrayLike<number>, size: number, start: number): number[] {
  const wanted = pixelAt(data, start);
  const seen = new Set([start]);
  const queue = [start];
  for (let at = 0; at < queue.length; at++) {
    const cell = queue[at];
    const x = cell % size;
    const beside = [x > 0 ? cell - 1 : -1, x < size - 1 ? cell + 1 : -1, cell - size, cell + size];
    for (const next of beside) {
      if (next < 0 || next >= size * size || seen.has(next) || pixelAt(data, next) !== wanted) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return queue;
}

/** The colours of a small picture, the most frequent first. See-through pixels are left out. */
export function coloursOf(data: ArrayLike<number>, most = 8): number[] {
  const count = new Map<number, number>();
  for (let cell = 0; cell * 4 < data.length; cell++) if (data[cell * 4 + 3] === 255) count.set(pixelAt(data, cell), (count.get(pixelAt(data, cell)) ?? 0) + 1);
  return [...count]
    .sort((a, b) => b[1] - a[1])
    .slice(0, most)
    .map(([colour]) => colour);
}

/** One SVG path per colour, made of whole pixels: `d` in units of one pixel. */
export function runsOf(data: ArrayLike<number>, size: number): { colour: number; d: string }[] {
  const paths = new Map<number, string>();
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; ) {
      const colour = pixelAt(data, y * size + x);
      let end = x + 1;
      while (end < size && pixelAt(data, y * size + end) === colour) end++;
      if (colour & 255) paths.set(colour, `${paths.get(colour) ?? ""}M${x} ${y}h${end - x}v1H${x}z`);
      x = end;
    }
  }
  return [...paths].map(([colour, d]) => ({ colour, d }));
}

export const cssColour = (colour: number): string => {
  const [r, g, b, a] = unpacked(colour);
  const hex = `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
  return a === 255 ? hex : `${hex}${a.toString(16).padStart(2, "0")}`;
};
