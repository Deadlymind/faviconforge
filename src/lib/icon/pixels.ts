// Pixels painted by hand. They lie over the drawn icon, one entry per pixel: whatever was not
// touched keeps following the design when its colours or letters change.

/**
 * What lies on one pixel: a colour as 0xRRGGBBAA (0 is see-through), or null where nothing was painted. A negative
 * number is a colour of the design and changes with it, in the dark version too: -1 is the background as it is at
 * this place, -256 the colour of the letters, and in between are the mixtures of both. -257 and -258 are the two
 * colours of the background wherever they are put.
 */
export type Touch = number | null;
export const groundTouch = -1;
export const inkTouch = -256;
export const lowestTouch = -258;
/** Row by row. An empty list means that nothing was painted at all. */
export type Touches = readonly Touch[];

export const untouched: Touches = [];

export const packed = (r: number, g: number, b: number, a = 255): number => ((r << 24) | (g << 16) | (b << 8) | a) >>> 0;
export const unpacked = (value: number): [number, number, number, number] => [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
export const packedHex = (hex: string): number => ((parseInt(hex.slice(1, 7), 16) << 8) | 255) >>> 0;
export const pixelAt = (data: ArrayLike<number>, cell: number): number => packed(data[cell * 4], data[cell * 4 + 1], data[cell * 4 + 2], data[cell * 4 + 3]);

export const countTouched = (touches: Touches): number => touches.reduce<number>((sum, touch) => (touch === null ? sum : sum + 1), 0);

/** Puts something on some cells: the same everywhere, or what `value` says for each. Null gives the pixels back to the design. */
export function paint(touches: Touches, size: number, cells: readonly number[], value: Touch | ((cell: number) => Touch)): Touches {
  const before: Touches = touches.length ? touches : new Array<Touch>(size * size).fill(null);
  const next = before.slice();
  for (const cell of cells) if (cell >= 0 && cell < next.length) next[cell] = typeof value === "function" ? value(cell) : value;
  if (next.every((touch, cell) => touch === before[cell])) return touches;
  return next.every((touch) => touch === null) ? untouched : next;
}

/** The colours of a design, as painted pixels use them. */
export interface Dyes {
  /** The icon without its mark, pixel by pixel. */
  ground: ArrayLike<number>;
  /** The colour of the letters, or of a picture in one colour. */
  ink: number;
  /** False when the mark has colours of its own, as an emoji has. */
  inked: boolean;
  /** The colours of the background: none, one, or both ends of a gradient. */
  field: readonly number[];
}

/** The colour that something painted has in this design. */
export function colourOf(touch: number, cell: number, { ground, ink, field }: Dyes): number {
  if (touch >= 0) return touch;
  if (touch < inkTouch) return field[inkTouch - 1 - touch] ?? field[0] ?? 0;
  const share = (groundTouch - touch) / 255;
  const [r, g, b, a] = unpacked(pixelAt(ground, cell));
  const under = (a / 255) * (1 - share);
  const whole = share + under;
  if (!whole) return 0;
  const [inkR, inkG, inkB] = unpacked(ink);
  const mix = (above: number, below: number) => Math.round((above * share + below * under) / whole);
  return packed(mix(inkR, r), mix(inkG, g), mix(inkB, b), Math.round(whole * 255));
}

/** A canvas rounds: colours that differ by a step or two are the same. */
const alike = (a: number, b: number): boolean => {
  const other = unpacked(b);
  return unpacked(a).every((part, at) => Math.abs(part - other[at]) <= 2);
};

/** What to keep for a colour that is painted here. A colour of the design stays tied to it, any other is what it is. */
export function touchOf(colour: number, cell: number, dyes: Dyes): number {
  const { ground, ink, inked, field } = dyes;
  if (inked && colour === ink) return inkTouch;
  const here = pixelAt(ground, cell);
  if (alike(colour, here)) return groundTouch;
  if (field.includes(colour)) return inkTouch - 1 - field.indexOf(colour);
  if (!inked) return colour;
  // The soft edge of a letter, taken up with the dropper: how much of it is the letter?
  const [from, to, now] = [unpacked(here), unpacked(ink), unpacked(colour)];
  const widest = [0, 1, 2].reduce((best, at) => (Math.abs(to[at] - from[at]) > Math.abs(to[best] - from[best]) ? at : best), 0);
  const across = to[widest] - from[widest];
  const share = !from[3] ? now[3] / 255 : Math.abs(across) < 24 ? 0 : (now[widest] - from[widest]) / across;
  const mixture = groundTouch - Math.round(share * 255);
  return mixture < groundTouch && mixture > inkTouch && alike(colourOf(mixture, cell, dyes), colour) ? mixture : colour;
}

/** The drawn icon with the painted pixels on top. */
export function overlay(data: Uint8ClampedArray<ArrayBuffer>, touches: Touches, dyes: Dyes): Uint8ClampedArray<ArrayBuffer> {
  if (!touches.length) return data;
  const out = data.slice();
  touches.forEach((touch, cell) => {
    if (touch !== null) out.set(unpacked(colourOf(touch, cell, dyes)), cell * 4);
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
