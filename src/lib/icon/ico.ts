/**
 * Icon files, both ways. This module has no DOM dependencies, so it also runs in Node.
 *
 * Written: each image is a 32-bit BGRA bitmap followed by a 1-bit AND mask, which is the classic
 * layout every browser, Windows version and image tool understands (PNG-compressed entries are only
 * guaranteed for 256 px images).
 * Read: everything that has ended up in icon files since 1985, with 1, 4, 8, 16, 24 and 32 bits, and PNG.
 */

interface IcoImage {
  width: number;
  height: number;
  /** RGBA pixels, top row first, straight (non-premultiplied) alpha. */
  data: Uint8Array | Uint8ClampedArray;
}

const FILE_HEADER = 6;
const DIR_ENTRY = 16;
const BITMAP_HEADER = 40;

function bitmapSize(width: number, height: number) {
  const maskRow = Math.ceil(width / 32) * 4;
  return BITMAP_HEADER + width * height * 4 + maskRow * height;
}

export function encodeIco(images: readonly IcoImage[]): Uint8Array<ArrayBuffer> {
  if (images.length === 0) throw new Error("An ICO file needs at least one image");
  for (const image of images) {
    if (image.width < 1 || image.height < 1 || image.width > 256 || image.height > 256) {
      throw new Error("ICO images must be between 1 and 256 pixels");
    }
    if (image.data.length !== image.width * image.height * 4) {
      throw new Error("ICO image data does not match its dimensions");
    }
  }

  const total = FILE_HEADER + DIR_ENTRY * images.length + images.reduce((n, i) => n + bitmapSize(i.width, i.height), 0);
  const bytes = new Uint8Array(total);
  const view = new DataView(bytes.buffer);

  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type: icon
  view.setUint16(4, images.length, true);

  let offset = FILE_HEADER + DIR_ENTRY * images.length;
  images.forEach((image, index) => {
    const { width, height, data } = image;
    const size = bitmapSize(width, height);
    const entry = FILE_HEADER + DIR_ENTRY * index;
    view.setUint8(entry, width === 256 ? 0 : width);
    view.setUint8(entry + 1, height === 256 ? 0 : height);
    view.setUint8(entry + 2, 0); // palette size
    view.setUint8(entry + 3, 0); // reserved
    view.setUint16(entry + 4, 1, true); // colour planes
    view.setUint16(entry + 6, 32, true); // bits per pixel
    view.setUint32(entry + 8, size, true);
    view.setUint32(entry + 12, offset, true);

    // BITMAPINFOHEADER. The height covers the colour bitmap plus the AND mask.
    view.setUint32(offset, BITMAP_HEADER, true);
    view.setInt32(offset + 4, width, true);
    view.setInt32(offset + 8, height * 2, true);
    view.setUint16(offset + 12, 1, true);
    view.setUint16(offset + 14, 32, true);
    view.setUint32(offset + 16, 0, true); // BI_RGB
    view.setUint32(offset + 20, width * height * 4, true);

    // Pixels: bottom row first, BGRA.
    let p = offset + BITMAP_HEADER;
    for (let y = height - 1; y >= 0; y--) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        bytes[p++] = data[i + 2];
        bytes[p++] = data[i + 1];
        bytes[p++] = data[i];
        bytes[p++] = data[i + 3];
      }
    }

    // AND mask: 1 = transparent. Rows are padded to 32 bits, bottom row first.
    const maskRow = Math.ceil(width / 32) * 4;
    for (let y = height - 1; y >= 0; y--) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] === 0) bytes[p + (x >> 3)] |= 0x80 >> (x & 7);
      }
      p += maskRow;
    }

    offset += size;
  });

  return bytes;
}

interface IcoEntry {
  /** The size of the picture itself. The table of contents may say something else. */
  width: number;
  height: number;
  /** What the table of contents says. */
  said: { width: number; height: number };
  bits: number;
  /** Length in bytes. */
  size: number;
  format: "bitmap" | "png";
  /** RGBA, for a bitmap that could be read. */
  pixels?: Uint8ClampedArray<ArrayBuffer>;
  /** The file inside, for a PNG. */
  png?: Uint8Array<ArrayBuffer>;
  /** Why the picture could not be read. */
  problem?: "cut" | "unknown";
}

/** Values per pixel, by the colour type of a PNG. */
const channels: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
const isPng = (bytes: Uint8Array) => bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;

/** Width, height, depth and transparency from the head of a PNG file. */
export function readPngHead(bytes: Uint8Array): { width: number; height: number; bits: number; colours: number; alpha: boolean } | null {
  if (!isPng(bytes)) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const depth = bytes[24];
  const type = bytes[25];
  let alpha = type === 4 || type === 6;
  let colours = 0;
  // A palette can carry its own transparency, in a chunk before the pixels.
  for (let at = 8; at + 8 <= bytes.length; ) {
    const length = view.getUint32(at);
    const name = String.fromCharCode(bytes[at + 4], bytes[at + 5], bytes[at + 6], bytes[at + 7]);
    if (name === "IDAT" || name === "IEND") break;
    if (name === "tRNS") alpha = true;
    if (name === "PLTE") colours = length / 3;
    at += 12 + length;
  }
  return { width: view.getUint32(16), height: view.getUint32(20), bits: depth * (channels[type] ?? 1), colours, alpha };
}

/** One of the four values of a pixel, taken out of its bits and stretched to 0…255. */
function channel(mask: number): (value: number) => number {
  const shift = mask ? 31 - Math.clz32(mask & -mask) : 0;
  const most = mask >>> shift;
  return (value) => (most ? (((value & mask) >>> shift) * 255) / most : 0);
}

/** The pixels of a bitmap as icon files hold it: colours from the bottom up, then a mask with one bit per pixel. */
function readBitmap(bytes: Uint8Array): Omit<IcoEntry, "said" | "size" | "format"> {
  if (bytes.length < 12) return { width: 0, height: 0, bits: 0, problem: "cut" };
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const header = view.getUint32(0, true);
  const old = header === 12;
  if (!old && (header < BITMAP_HEADER || bytes.length < BITMAP_HEADER)) return { width: 0, height: 0, bits: 0, problem: "unknown" };
  const width = old ? view.getUint16(4, true) : view.getInt32(4, true);
  const height = Math.abs(old ? view.getUint16(6, true) : view.getInt32(8, true)) >> 1;
  const bits = view.getUint16(old ? 10 : 14, true);
  const packing = old ? 0 : view.getUint32(16, true);
  if (width < 1 || height < 1 || width > 1024 || height > 1024 || ![1, 4, 8, 16, 24, 32].includes(bits) || (packing !== 0 && packing !== 3)) return { width: Math.max(0, width), height, bits, problem: "unknown" };

  const step = old ? 3 : 4;
  const colours = bits <= 8 ? (old ? 0 : view.getUint32(32, true)) || 2 ** bits : 0;
  const table = header + (packing === 3 && header === BITMAP_HEADER ? 12 : 0);
  const start = table + colours * step;
  const row = Math.ceil((width * bits) / 32) * 4;
  const maskRow = Math.ceil(width / 32) * 4;
  const mask = start + row * height;
  if (mask > bytes.length) return { width, height, bits, problem: "cut" };
  const hasMask = mask + maskRow * height <= bytes.length;

  // Pixels of 16 and 32 bits can say themselves which bits belong to which colour.
  const own = packing === 3 && bits >= 16 ? [40, 44, 48].map((at) => view.getUint32(at, true)) : bits === 16 ? [0x7c00, 0x3e0, 0x1f] : [0xff0000, 0xff00, 0xff];
  const [red, green, blue] = own.map(channel);
  const [r, g, b] = own;
  const alphaOf = channel(packing === 3 && header >= 56 ? view.getUint32(52, true) : ~(r | g | b));

  const pixels = new Uint8ClampedArray(width * height * 4);
  let seen = false;
  for (let y = 0; y < height; y++) {
    const from = start + (height - 1 - y) * row;
    for (let x = 0; x < width; x++) {
      const to = (y * width + x) * 4;
      if (bits <= 8) {
        const place = x * bits;
        const index = (bytes[from + (place >> 3)] >> (8 - bits - (place & 7))) & (2 ** bits - 1);
        const at = table + Math.min(index, colours - 1) * step;
        pixels.set([bytes[at + 2], bytes[at + 1], bytes[at], 255], to);
      } else if (bits === 24) {
        const at = from + x * 3;
        pixels.set([bytes[at + 2], bytes[at + 1], bytes[at], 255], to);
      } else {
        const value = bits === 16 ? view.getUint16(from + x * 2, true) : view.getUint32(from + x * 4, true);
        const alpha = bits === 16 ? 255 : alphaOf(value);
        if (alpha) seen = true;
        pixels.set([red(value), green(value), blue(value), alpha], to);
      }
    }
  }
  // Old programs left the fourth byte empty: then only the mask says what is see-through.
  const byMask = bits < 32 || !seen;
  if (byMask) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const hidden = hasMask && (bytes[mask + (height - 1 - y) * maskRow + (x >> 3)] >> (7 - (x & 7))) & 1;
        pixels[(y * width + x) * 4 + 3] = hidden ? 0 : 255;
      }
    }
  }
  return { width, height, bits, pixels };
}

/** Everything in an icon or cursor file. Throws when it is neither. */
export function decodeIco(bytes: Uint8Array): IcoEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const type = bytes.length >= FILE_HEADER ? view.getUint16(2, true) : 0;
  if ((type !== 1 && type !== 2) || view.getUint16(0, true) !== 0) throw new Error("Not an ICO file");
  const count = view.getUint16(4, true);
  if (FILE_HEADER + DIR_ENTRY * count > bytes.length) throw new Error("ICO directory is truncated");
  return Array.from({ length: count }, (_, index): IcoEntry => {
    const entry = FILE_HEADER + DIR_ENTRY * index;
    const size = view.getUint32(entry + 8, true);
    const offset = view.getUint32(entry + 12, true);
    const said = { width: bytes[entry] || 256, height: bytes[entry + 1] || 256 };
    // A copy: the picture lives on after the file is closed.
    const part = new Uint8Array(bytes.subarray(offset, offset + size));
    const base = { said, size };
    if (offset + size > bytes.length || !size) return { ...said, ...base, bits: view.getUint16(entry + 6, true), format: isPng(part) ? "png" : "bitmap", problem: "cut" };
    const head = readPngHead(part);
    if (head) return { ...base, width: head.width, height: head.height, bits: head.bits, format: "png", png: part };
    const { width, height, ...rest } = readBitmap(part);
    return { ...base, ...rest, width: width || said.width, height: height || said.height, format: "bitmap" };
  });
}

/** The largest picture that can be read, and of two with the same size the one with more colours. */
export function largestOf(bytes: Uint8Array): IcoEntry | null {
  return decodeIco(bytes)
    .filter((entry) => entry.png || entry.pixels)
    .reduce<IcoEntry | null>((best, entry) => (!best || entry.width * entry.height > best.width * best.height || (entry.width === best.width && entry.bits > best.bits) ? entry : best), null);
}
