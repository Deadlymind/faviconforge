// Helpers for the journeys through this app.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { type Download, expect, type Page } from "@playwright/test";
import { unzipSync } from "fflate";
import { settle } from "./site";

export const pictures = "e2e/.shots";
export const reports = "e2e/.report";
mkdirSync(pictures, { recursive: true });
mkdirSync(reports, { recursive: true });

export const note = (name: string, content: unknown): void => writeFileSync(`${reports}/${name}`, typeof content === "string" ? content : JSON.stringify(content, null, 1));

/** Puts a finished file aside, to be taken apart after the run. */
export const keep = (name: string, path: string): void => copyFileSync(path, `${reports}/${name}`);

/** Waits until no pixel is turning over any more. */
export const still = (page: Page) =>
  page.waitForFunction(() => !document.getAnimations().some(({ playState, effect }) => playState === "running" && (effect as KeyframeEffect | null)?.target?.closest(".board-cells")));

/** The colours of the large pixels, row by row, as #rrggbb, #rrggbbaa or "transparent". */
export async function boardColours(page: Page): Promise<string[]> {
  await still(page);
  return page.locator(".board-cells i").evaluateAll((cells) =>
    cells.map((cell) => {
      const [r, g, b, a = 1] = getComputedStyle(cell).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [];
      const hex = (value: number) => Math.round(value).toString(16).padStart(2, "0");
      return a === 0 ? "transparent" : `#${hex(r)}${hex(g)}${hex(b)}${a < 1 ? hex(a * 255) : ""}`;
    }),
  );
}

/** Presses on one large pixel and draws to another one. */
export async function drawLine(page: Page, size: number, from: readonly [number, number], to: readonly [number, number] = from): Promise<void> {
  const board = page.locator(".board-cells");
  await board.scrollIntoViewIfNeeded();
  const box = await board.boundingBox();
  if (!box) throw new Error("no board");
  const at = ([x, y]: readonly [number, number]) => [box.x + (box.width / size) * (x + 0.5), box.y + (box.height / size) * (y + 0.5)] as const;
  await page.mouse.move(...at(from));
  await page.mouse.down();
  if (to !== from) await page.mouse.move(...at(to), { steps: 4 });
  await page.mouse.up();
}

/** Opens a page and waits until the engine has drawn. */
export async function open(page: Page, address: string): Promise<void> {
  await page.goto(address);
  await settle(page);
  await page.waitForSelector("main canvas", { state: "attached" });
}

/** Where a name does not begin in sight, or leaves its place, in the drawn windows and phones. Its end may be cut. */
export const misplaced = (page: Page, name: string): Promise<string[]> =>
  page.evaluate((wanted) => {
    const found: string[] = [];
    let seen = 0;
    for (const picture of document.querySelectorAll(".window, .phone, .strip")) {
      if (!picture.checkVisibility()) continue;
      const frame = picture.getBoundingClientRect();
      const texts = document.createTreeWalker(picture, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        const text = texts.currentNode as Text;
        const place = text.parentElement;
        if (!place || text.data.toLowerCase() !== wanted.toLowerCase()) continue;
        seen += 1;
        const box = place.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(text);
        const whole = range.getBoundingClientRect();
        range.setEnd(text, 1);
        const first = range.getBoundingClientRect();
        const where = `${picture.className} ${place.tagName.toLowerCase()} .${place.className || place.parentElement?.className}`;
        if (first.width === 0 || first.left < Math.max(box.left, frame.left) - 1 || first.right > Math.min(box.right, frame.right) + 1) found.push(`${where}: begins out of sight`);
        if (whole.top < box.top - 1 || whole.bottom > box.bottom + 1) found.push(`${where}: falls out of its place`);
      }
    }
    return seen ? [...new Set(found)] : ["the name is nowhere"];
  }, name);

export async function filesIn(download: Download): Promise<Record<string, Uint8Array>> {
  return unzipSync(new Uint8Array(readFileSync(await download.path())));
}

export async function save(page: Page, press: () => Promise<void>): Promise<Download> {
  const waiting = page.waitForEvent("download");
  await press();
  return waiting;
}

/** The pixels of a picture as the browser reads them: RGBA, row by row. */
export const pixelsIn = (page: Page, bytes: Uint8Array, type = "image/png"): Promise<number[]> =>
  page.evaluate(
    async ([data, kind]) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(data as number[])], { type: kind as string }));
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(bitmap, 0, 0);
      return Array.from(ctx?.getImageData(0, 0, canvas.width, canvas.height).data ?? []);
    },
    [Array.from(bytes), type] as const,
  );

/** One pixel as #rrggbb, or "transparent". */
export function hexAt(pixels: ArrayLike<number>, size: number, x: number, y: number): string {
  const at = (y * size + x) * 4;
  return pixels[at + 3] === 0 ? "transparent" : `#${[0, 1, 2].map((part) => pixels[at + part].toString(16).padStart(2, "0")).join("")}`;
}

/** A drawing as the browser shows it at one size, in a light or in a dark theme. `stage` is a page with nothing on it. */
export async function svgAt(stage: Page, svg: string, scheme: "light" | "dark", size: number): Promise<number[]> {
  await stage.emulateMedia({ colorScheme: scheme });
  await stage.setContent(`<html style="color-scheme:${scheme}"><body style="margin:0;background:#777"><img width="${size}" height="${size}" style="display:block" src="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}"></body></html>`);
  await stage.locator("img").evaluate((image) => (image as HTMLImageElement).decode());
  return pixelsIn(stage, new Uint8Array(await stage.screenshot({ clip: { x: 0, y: 0, width: size, height: size } })));
}

/** Opens a file with the button or menu entry that asks for one. */
export async function choose(page: Page, press: () => Promise<void>, file: { name: string; mimeType: string; buffer: Buffer }): Promise<void> {
  const waiting = page.waitForEvent("filechooser");
  await press();
  await (await waiting).setFiles(file);
}

/** Width and height of a PNG, from its head. */
export function pngSize(bytes: Uint8Array): [number, number] {
  expect(Array.from(bytes.subarray(0, 4)), "a PNG file").toEqual([0x89, 0x50, 0x4e, 0x47]);
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  return [view.getUint32(16), view.getUint32(20)];
}

/** A PNG with a box of one colour on nothing. */
export const pictureFile = async (page: Page, width: number, height: number, colour: string, box: readonly [number, number, number, number]): Promise<Buffer> =>
  Buffer.from(
    await page.evaluate(
      ([w, h, fill, x, y, across, down]) => {
        const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
        const ctx = canvas.getContext("2d");
        if (ctx) ctx.fillStyle = fill;
        ctx?.fillRect(x, y, across, down);
        return canvas.toDataURL("image/png").split(",")[1];
      },
      [width, height, colour, ...box] as const,
    ),
    "base64",
  );

/**
 * A photo as a camera writes it: stored on its side, with a note where it was taken.
 * Red on the left and blue on the right, until somebody turns it.
 */
export async function photo(page: Page, width: number, height: number, place: string): Promise<Buffer> {
  const jpeg = Buffer.from(
    await page.evaluate(
      ([w, h]) => {
        const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("no canvas");
        ctx.fillStyle = "#d02020";
        ctx.fillRect(0, 0, w / 2, h);
        ctx.fillStyle = "#2040d0";
        ctx.fillRect(w / 2, 0, w / 2, h);
        return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
      },
      [width, height] as const,
    ),
    "base64",
  );
  const words = Buffer.from(`${place}\0`, "latin1");
  // A table with two entries: what is in the picture, and which side of it is up.
  const table = Buffer.alloc(38);
  table.write("MM\0*", 0, "latin1");
  table.writeUInt32BE(8, 4);
  table.writeUInt16BE(2, 8);
  for (const [at, tag, type, count] of [[10, 0x010e, 2, words.length], [22, 0x0112, 3, 1]]) {
    table.writeUInt16BE(tag, at);
    table.writeUInt16BE(type, at + 2);
    table.writeUInt32BE(count, at + 4);
  }
  table.writeUInt32BE(table.length, 18);
  table.writeUInt16BE(6, 30);
  const head = Buffer.from([0xff, 0xe1, 0, 0]);
  const body = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), table, words]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), head, body, jpeg.subarray(2)]);
}

/**
 * Makes every word that would be translated 40 % longer, or puts words of another script in its place.
 * Names of files and what people typed stay.
 */
export const stretch = (page: Page, script: readonly string[] = [], between = " ") =>
  page.evaluate(([others, gap]) => {
    let at = 0;
    const skip = "[data-kit], [data-user-content], .brand, script, style, noscript, code, pre";
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: (node) => (node instanceof Element && node.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const text = node.nodeValue ?? "";
      if (!others.length) node.nodeValue = text.replace(/(?<=^|\s)\p{L}{3,}(?=$|[\s,:;?]|\.(?:\s|$))/gu, (word) => word + word.slice(1, 1 + Math.ceil(word.length * 0.4)));
      // Words of the other script are there already: this text has its translation.
      else if (/[a-z]{3}/i.test(text) && !/[^\u0000-\u024f\u2000-\u22ff]/.test(text))
        node.nodeValue = text
          .split(/\s+/)
          .map((word) => (/^[a-z]{3}/i.test(word) ? others[(at += 1) % others.length] : word))
          .join(gap);
    }
  }, [script, between] as const);
