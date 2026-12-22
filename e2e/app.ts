// Helpers for the journeys through this app.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { type Download, expect, type Page } from "@playwright/test";
import { unzipSync } from "fflate";
import { settle } from "./site";

export const pictures = "e2e/.shots";
export const reports = "e2e/.report";
mkdirSync(pictures, { recursive: true });
mkdirSync(reports, { recursive: true });

export const note = (name: string, content: unknown): void => writeFileSync(`${reports}/${name}`, typeof content === "string" ? content : JSON.stringify(content, null, 1));

/** The colours of the large pixels, row by row, as #rrggbb, #rrggbbaa or "transparent". */
export const boardColours = (page: Page): Promise<string[]> =>
  page.locator(".board-cells i").evaluateAll((cells) =>
    cells.map((cell) => {
      const [r, g, b, a = 1] = getComputedStyle(cell).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [];
      const hex = (value: number) => Math.round(value).toString(16).padStart(2, "0");
      return a === 0 ? "transparent" : `#${hex(r)}${hex(g)}${hex(b)}${a < 1 ? hex(a * 255) : ""}`;
    }),
  );

/** Opens a page and waits until the engine has drawn. */
export async function open(page: Page, address: string): Promise<void> {
  await page.goto(address);
  await settle(page);
  await page.waitForSelector("canvas");
}

export async function filesIn(download: Download): Promise<Record<string, Uint8Array>> {
  return unzipSync(new Uint8Array(readFileSync(await download.path())));
}

export async function save(page: Page, press: () => Promise<void>): Promise<Download> {
  const waiting = page.waitForEvent("download");
  await press();
  return waiting;
}

/** Width and height of a PNG, from its head. */
export function pngSize(bytes: Uint8Array): [number, number] {
  expect(Array.from(bytes.subarray(0, 4)), "a PNG file").toEqual([0x89, 0x50, 0x4e, 0x47]);
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  return [view.getUint32(16), view.getUint32(20)];
}
