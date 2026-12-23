// The marks for test sites, called badges on the page. All of them are drawn from whole sixteenths of the icon, so they are
// sharp in every size, from the 16 px tab icon up.
import type { MarkShape, SiteMark } from "./types";

/** Outlines on a grid of 16 × 16. */
export const markPaths: Record<MarkShape, string> = {
  corner: `M16 8v8H8${"v-1h1".repeat(8)}z`,
  bar: "M0 12h16v4H0z",
  dot: "M11 9h3v1h1v1h1v3h-1v1h-1v1h-3v-1h-1v-1h-1v-3h1v-1h1z",
};

/** Where the letter goes, in sixteenths: its middle, and the box it has to fit into. */
export const markLetter: Record<MarkShape, { x: number; y: number; box: number }> = {
  corner: { x: 13.1, y: 13.1, box: 3.6 },
  bar: { x: 8, y: 14, box: 2.4 },
  dot: { x: 12.5, y: 12.5, box: 3.8 },
};

/** Below this size a letter would only be a smudge. */
export const letterFrom = 48;

export const siteNames: Record<SiteMark["id"], string> = { staging: "Staging", local: "Local" };
