// From dropped files to pictures: ZIPs are unpacked, and every picture can be had as a canvas.
import { loadPicture } from "./assets";
import type { Found, GivenFile } from "./inspect";
import { canvasImageData, context, createCanvas } from "./render";

const mostBytes = 60_000_000;
/** Files that have to do with icons. Everything else in a ZIP stays packed. */
const wanted = /\.(ico|cur|png|svg|jpe?g|gif|webp|avif|bmp|webmanifest|json|html?|txt)$/i;
const isZip = (bytes: Uint8Array): boolean => bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4;

/** Reads the files, with everything that lies in ZIPs. Throws with a sentence for people. */
export async function openFiles(files: readonly File[]): Promise<GivenFile[]> {
  if (files.reduce((sum, { size }) => sum + size, 0) > mostBytes) throw new Error("That is more than 60 MB. Icons are small: choose only their files.");
  const opened: GivenFile[] = [];
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!isZip(bytes)) {
      opened.push({ name: file.name, bytes });
      continue;
    }
    const { unzipSync } = await import("fflate");
    let unpacked = 0;
    try {
      const inside = unzipSync(bytes, {
        filter: ({ name, originalSize }) => {
          // Our own ZIPs carry the design in a folder: its picture is not an icon of the site.
          if (!wanted.test(name) || /(^|\/)(__MACOSX|design)\/|(^|\/)\./.test(name)) return false;
          unpacked += originalSize;
          return unpacked < mostBytes;
        },
      });
      for (const [name, content] of Object.entries(inside)) opened.push({ name, bytes: new Uint8Array(content) });
    } catch {
      throw new Error("The ZIP file is damaged or not complete.");
    }
  }
  return opened;
}

const drawn = new WeakMap<Found, Promise<HTMLCanvasElement>>();

/** A found picture in its own size. A vector is drawn 512 px wide. */
export function canvasOf(found: Found): Promise<HTMLCanvasElement> {
  let pending = drawn.get(found);
  if (!pending) {
    pending = (async () => {
      const { pixels, blob, width, height, kind, file } = found;
      if (pixels) {
        const canvas = createCanvas(width, height);
        context(canvas).putImageData(new ImageData(pixels, width, height), 0, 0);
        return canvas;
      }
      if (!blob) throw new Error("nothing to draw");
      if (kind === "svg") {
        const { element, width: w, height: h } = await loadPicture({ name: file, blob });
        const k = 512 / Math.max(w, h);
        const canvas = createCanvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
        if (element) context(canvas).drawImage(element, 0, 0, canvas.width, canvas.height);
        return canvas;
      }
      const bitmap = await createImageBitmap(blob);
      const canvas = createCanvas(bitmap.width, bitmap.height);
      context(canvas).drawImage(bitmap, 0, 0);
      bitmap.close();
      return canvas;
    })();
    pending.catch(() => undefined);
    drawn.set(found, pending);
  }
  return pending;
}

export const pixelsOf = async (found: Found): Promise<Uint8ClampedArray<ArrayBuffer>> => canvasImageData(await canvasOf(found)).data as Uint8ClampedArray<ArrayBuffer>;
