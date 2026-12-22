// Lines a mark up with the pixel grid. An edge that falls between two pixels is drawn as a grey
// one. Moving the mark by a fraction of a pixel, or resizing it by a few percent, often puts most
// of its edges on the grid. Every position is tried on a finer drawing of the mark: a table of
// running sums tells the ink in each pixel with four look-ups, however fine that drawing is.

export interface Fit {
  /** Factor for the size of the mark. */
  scale: number;
  /** Shift in pixels of the small icon. */
  dx: number;
  dy: number;
  /** Share of the ink that lies in half-covered pixels, 0 (all sharp) to 0.5. */
  soft: number;
  /** The same for the mark where it was. */
  before: number;
}

interface Table {
  sums: Float64Array;
  /** All the ink there is, in whole pixels of the small icon. */
  ink: number;
}

/** Running sums of the ink, with one row and column of zeros in front. */
function tabulate(ink: ArrayLike<number>, wide: number, over: number): Table {
  const sums = new Float64Array((wide + 1) * (wide + 1));
  for (let y = 0; y < wide; y++) {
    let row = 0;
    for (let x = 0; x < wide; x++) {
      row += ink[y * wide + x];
      sums[(y + 1) * (wide + 1) + x + 1] = sums[y * (wide + 1) + x + 1] + row;
    }
  }
  return { sums, ink: sums[sums.length - 1] / (over * over * 255) };
}

/** How soft the mark looks when it is moved by `dx`, `dy` fine cells, and how much of it is cut off. */
function look({ sums, ink }: Table, size: number, over: number, dx: number, dy: number): { soft: number; lost: number } {
  const wide = size * over;
  const clamp = (value: number) => Math.min(wide, Math.max(0, value));
  const full = over * over * 255;
  let kept = 0;
  let soft = 0;
  for (let y = 0; y < size; y++) {
    const top = clamp(y * over - dy) * (wide + 1);
    const bottom = clamp((y + 1) * over - dy) * (wide + 1);
    for (let x = 0; x < size; x++) {
      const left = clamp(x * over - dx);
      const right = clamp((x + 1) * over - dx);
      const cover = (sums[bottom + right] - sums[bottom + left] - sums[top + right] + sums[top + left]) / full;
      kept += cover;
      soft += Math.min(cover, 1 - cover);
    }
  }
  return { soft: kept > 0 ? soft / kept : 0, lost: ink > 0 ? 1 - kept / ink : 0 };
}

/**
 * The best place for a mark on a grid of `size` × `size` pixels.
 * `draw(scale, over, dx, dy)` gives its ink, 0 to 255, on a grid that is `over` times finer.
 */
export function bestFit(draw: (scale: number, over: number, dx: number, dy: number) => ArrayLike<number>, size: number, scales: readonly number[] = [0.9, 0.925, 0.95, 0.975, 1, 1.025, 1.05, 1.075, 1.1]): Fit {
  const search = (start: Fit, over: number, reach: number, factors: readonly number[]): Fit => {
    let best = start;
    let lowest = Number.POSITIVE_INFINITY;
    for (const factor of factors) {
      const scale = start.scale * factor;
      const table = tabulate(draw(scale, over, start.dx, start.dy), size * over, over);
      for (let y = -reach; y <= reach; y++) {
        for (let x = -reach; x <= reach; x++) {
          const { soft, lost } = look(table, size, over, x, y);
          const dx = start.dx + x / over;
          const dy = start.dy + y / over;
          // Of two positions that are equally sharp, the one closer to the design wins.
          const cost = soft + 5 * lost + 0.15 * Math.abs(scale - 1) + 0.015 * Math.hypot(dx, dy);
          if (cost < lowest - 1e-9) {
            lowest = cost;
            best = { ...start, scale, dx, dy, soft };
          }
        }
      }
    }
    return best;
  };
  const { soft: before } = look(tabulate(draw(1, 8, 0, 0), size * 8, 8), size, 8, 0, 0);
  const still: Fit = { scale: 1, dx: 0, dy: 0, soft: before, before };
  // A photo has no edges inside the tile, and an empty tile has none at all.
  if (before < 0.01) return still;
  const rough = search(still, 6, 3, scales);
  const fine = search(rough, size > 16 ? 8 : 16, 2, [0.985, 0.9925, 1, 1.0075, 1.015]);
  return fine.soft < before - 0.005 ? fine : still;
}

/** Pixels that are all but full become full, and all but empty ones empty. Changes only the opacity. */
export function clean(data: Uint8ClampedArray, edge = 20): void {
  for (let at = 3; at < data.length; at += 4) {
    if (data[at] < edge) data[at] = 0;
    else if (data[at] > 255 - edge) data[at] = 255;
  }
}
