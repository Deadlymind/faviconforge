/**
 * Minimal ICO encoder.
 *
 * Each image is stored as a 32-bit BGRA device-independent bitmap followed by a
 * 1-bit AND mask, which is the classic layout every browser, Windows version
 * and image tool understands (PNG-compressed entries are only guaranteed for
 * 256 px images). This module has no DOM dependencies, so it also runs in Node.
 */

export interface IcoImage {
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

export function encodeIco(images: IcoImage[]): Uint8Array {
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

export interface IcoEntry {
  width: number;
  height: number;
  bitsPerPixel: number;
  size: number;
  offset: number;
}

/** Read the directory of an ICO file. Throws when the file is not a valid icon. */
export function readIcoDirectory(bytes: Uint8Array): IcoEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < FILE_HEADER || view.getUint16(0, true) !== 0 || view.getUint16(2, true) !== 1) {
    throw new Error("Not an ICO file");
  }
  const count = view.getUint16(4, true);
  const entries: IcoEntry[] = [];
  for (let i = 0; i < count; i++) {
    const entry = FILE_HEADER + DIR_ENTRY * i;
    if (entry + DIR_ENTRY > bytes.length) throw new Error("ICO directory is truncated");
    const size = view.getUint32(entry + 8, true);
    const offset = view.getUint32(entry + 12, true);
    if (offset + size > bytes.length) throw new Error("ICO image data is truncated");
    entries.push({
      width: view.getUint8(entry) || 256,
      height: view.getUint8(entry + 1) || 256,
      bitsPerPixel: view.getUint16(entry + 6, true),
      size,
      offset,
    });
  }
  return entries;
}
