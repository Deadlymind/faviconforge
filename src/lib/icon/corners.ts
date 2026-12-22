// A browser rounds the corners of a small tile a little differently at the top and at the bottom. In an
// icon of sixteen pixels that shows. So the share of each pixel is counted here, the same at all four corners.

const fine = 16;

/** How much of each pixel a tile with round corners covers, from 0 to 255, row by row. */
export function cover(size: number, radius: number): Uint8ClampedArray {
  const shares = new Uint8ClampedArray(size * size).fill(255);
  const reach = Math.min(Math.ceil(radius), Math.ceil(size / 2));
  for (let y = 0; y < reach; y++) {
    for (let x = 0; x < reach; x++) {
      let inside = 0;
      for (let v = 0.5; v < fine; v++) {
        for (let u = 0.5; u < fine; u++) {
          if (Math.hypot(Math.max(0, radius - x - u / fine), Math.max(0, radius - y - v / fine)) <= radius) inside++;
        }
      }
      const counted = (inside * 255) / (fine * fine);
      // Nobody sees a hundredth of a pixel, but it would be one more grey to paint around.
      const share = counted > 250 ? 255 : counted < 5 ? 0 : counted;
      for (const row of [y, size - 1 - y]) for (const column of [x, size - 1 - x]) shares[row * size + column] = share;
    }
  }
  return shares;
}
