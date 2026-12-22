"use client";
// The icon of this very browser tab. While somebody works on an icon the tab wears it, and so does the
// first tab in the head of the page, for browsers that show no icons in their own tabs.
import { useSyncExternalStore } from "react";
import type { Sheet } from "./icon/sheet";

let worn: string | null = null;
const listeners = new Set<() => void>();
const listen = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const useWorn = (): string | null =>
  useSyncExternalStore(
    listen,
    () => worn,
    () => null,
  );

const mine = "worn-icon";
/** What the page's own icon links are called while they are out of use. */
const aside = "icon-aside";

/** Puts this picture into the browser tab. `null` gives the tab its own icon back. */
export function wear(address: string | null): void {
  if (address === worn && Boolean(document.getElementById(mine)) === Boolean(address)) return;
  worn = address;
  for (const listener of listeners) listener();
  document.getElementById(mine)?.remove();
  for (const link of document.head.querySelectorAll<HTMLLinkElement>(address ? 'link[rel="icon"]' : `link[rel="${aside}"]`)) link.rel = address ? aside : "icon";
  if (!address) return;
  // A new element: some browsers do not look again when only the address of the old one changes.
  const link = document.createElement("link");
  link.id = mine;
  link.rel = "icon";
  link.type = "image/png";
  link.href = address;
  document.head.append(link);
}

/** The icon as a picture for the tab. Screens with more dots get every pixel twice, so that it stays sharp there too. */
export function tabPicture(sheet: Sheet, size: 16 | 32): string {
  const wide = Math.max(size, 32);
  const canvas = document.createElement("canvas");
  canvas.width = wide;
  canvas.height = wide;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet.canvas("tab", size), 0, 0, wide, wide);
  return canvas.toDataURL("image/png");
}
