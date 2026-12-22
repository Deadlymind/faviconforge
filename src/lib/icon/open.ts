// From dropped files to pictures: ZIPs are unpacked, and every picture can be had as a canvas.
import { kindOf, loadPicture } from "./assets";
import { type Found, type GivenFile, inspect, type Report, type Seen } from "./inspect";
import { canvasImageData, context, createCanvas } from "./render";
import type { Work } from "./types";
import { designFile, designFolder, unpackWork } from "./work";

const mostBytes = 60_000_000;
const tooLarge = "That is more than 60 MB. Icons are small: choose only their files.";
/** More pictures than any website needs. A whole library of icons would take minutes to draw. */
const mostPictures = 400;
/** Files that have to do with icons. Everything else in a ZIP stays packed. */
const isPicture = /\.(ico|cur|png|svg|jpe?g|gif|webp|avif|bmp)$/i;
const isText = /\.(webmanifest|json|html?|txt)$/i;
const torn = "The ZIP file is damaged or not complete.";
const isZip = (bytes: Uint8Array): boolean => bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4;

/** Reads the files, with everything that lies in ZIPs. Throws with a sentence for people. */
export async function openFiles(files: readonly File[]): Promise<GivenFile[]> {
  if (files.reduce((sum, { size }) => sum + size, 0) > mostBytes) throw new Error(tooLarge);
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
      // Our own ZIPs carry the design in a folder: its picture is not an icon of the site.
      const ours: string[] = [];
      const note = (name: string) => {
        if (`/${name}`.endsWith(`/${designFile}`)) ours.push(name.slice(0, designFolder.length - designFile.length));
        return false;
      };
      unzipSync(bytes, { filter: ({ name }) => note(name) });
      const inside = unzipSync(bytes, {
        filter: ({ name, originalSize }) => {
          if (!(isPicture.test(name) || isText.test(name)) || /(^|\/)(__MACOSX\/|\.)/.test(name) || ours.some((folder) => name.startsWith(folder))) return false;
          unpacked += originalSize;
          return unpacked < mostBytes;
        },
      });
      for (const [name, content] of Object.entries(inside)) opened.push({ name, bytes: new Uint8Array(content) });
    } catch {
      throw new Error(torn);
    }
    // Half of a ZIP would be judged as if the rest were missing.
    if (unpacked >= mostBytes) throw new Error(tooLarge);
  }
  if (opened.filter(({ name }) => isPicture.test(name)).length > mostPictures) throw new Error("There are more than 400 pictures in it. Choose only the icons of one website.");
  return opened;
}

/**
 * The design in a ZIP that was made here, or null when there is none. Somebody may have packed the folder
 * again, one level deeper. Throws with a sentence for people when the ZIP is damaged.
 */
export async function designIn(file: File): Promise<Work | null> {
  if ((await kindOf(file, file.name)) !== "zip") return null;
  const { unzipSync } = await import("fflate");
  const bytes = new Uint8Array(await file.arrayBuffer());
  let inside: [string, Uint8Array][];
  try {
    inside = Object.entries(unzipSync(bytes, { filter: ({ name, originalSize }) => `/${name}`.includes(`/${designFolder}`) && originalSize < mostBytes }));
  } catch {
    throw new Error(torn);
  }
  const root = inside.find(([name]) => `/${name}`.endsWith(`/${designFile}`))?.[0].slice(0, -designFile.length) ?? "";
  return unpackWork(new Map(inside.filter(([name]) => name.startsWith(root)).map(([name, content]) => [name.slice(root.length), new Uint8Array(content)])));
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

/** Looks into the files, and draws every picture in them once: the head of a file can be fine and the rest of it torn off. */
export async function lookInto(files: readonly GivenFile[]): Promise<Report> {
  const promised = inspect(files);
  const seen = new Map<string, Seen>();
  const canvases = new Map<string, Promise<HTMLCanvasElement>>();
  for (const found of promised.pictures) {
    if (!found.blob || found.broken) continue;
    const pending = canvasOf(found);
    canvases.set(found.id, pending);
    try {
      const { width, height } = await pending;
      if (found.kind !== "svg") seen.set(found.id, { width, height });
    } catch {
      seen.set(found.id, "nothing");
    }
  }
  const report = inspect(files, seen);
  for (const found of report.pictures) {
    const canvas = canvases.get(found.id);
    if (canvas) drawn.set(found, canvas);
  }
  return report;
}

export const pixelsOf = async (found: Found): Promise<Uint8ClampedArray<ArrayBuffer>> => canvasImageData(await canvasOf(found)).data as Uint8ClampedArray<ArrayBuffer>;
