import { describe, expect, it } from "vitest";
import { cover } from "./corners";
import { area, coloursOf, countTouched, cssColour, line, mirrored, overlay, packedHex, paint, pixelAt, runsOf, unpacked, untouched } from "./pixels";

const blank = (size: number) => new Uint8ClampedArray(size * size * 4);

describe("round corners", () => {
  it("are the same at all four corners, and as large as the shape", () => {
    for (const [size, radius] of [[16, 3.52], [16, 8], [32, 7.04], [48, 1]]) {
      const shares = cover(size, radius);
      const at = (x: number, y: number) => shares[y * size + x];
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) expect([at(size - 1 - x, y), at(x, size - 1 - y), at(y, x)]).toEqual([at(x, y), at(x, y), at(x, y)]);
      }
      const covered = shares.reduce((sum, share) => sum + share, 0) / 255;
      expect(Math.abs(covered - (size * size - (4 - Math.PI) * radius * radius))).toBeLessThan(0.2);
    }
  });

  it("leave a square tile alone, and the middle of every tile", () => {
    expect(new Set(cover(16, 0))).toEqual(new Set([255]));
    // Worked out on paper: the arc leaves 0.337 and 0.837 of the two pixels beside the corner of a rounded icon.
    expect(Array.from(cover(16, 3.52).slice(0, 5))).toEqual([0, 86, 213, 255, 255]);
  });
});

describe("painted pixels", () => {
  it("paints, counts and gives back", () => {
    const red = packedHex("#ff0000");
    const some = paint(untouched, 16, [0, 5, 255], red);
    expect(countTouched(some)).toBe(3);
    expect(paint(some, 16, [5], red)).toBe(some);
    expect(countTouched(paint(some, 16, [5], null))).toBe(2);
    // Nothing painted is the same as never touched, so that the design counts as unchanged.
    expect(paint(some, 16, [0, 5, 255], null)).toBe(untouched);
    expect(countTouched(paint(untouched, 16, [-1, 256], red))).toBe(0);
  });

  it("lies over the drawing without changing it", () => {
    const drawing = blank(16).fill(200);
    const out = overlay(drawing, paint(untouched, 16, [17], 0));
    expect(out[17 * 4 + 3]).toBe(0);
    expect(drawing[17 * 4 + 3]).toBe(200);
    expect(out[18 * 4 + 3]).toBe(200);
    expect(overlay(drawing, untouched)).toBe(drawing);
  });

  it("keeps the exact colour, also a half transparent one", () => {
    expect(unpacked(packedHex("#e8481c"))).toEqual([232, 72, 28, 255]);
    expect(cssColour(packedHex("#e8481c"))).toBe("#e8481c");
    const data = blank(2);
    data.set([1, 2, 3, 128], 4);
    expect(cssColour(pixelAt(data, 1))).toBe("#01020380");
  });

  it("draws a line without holes in every direction", () => {
    for (const [from, to] of [[0, 255], [255, 0], [15, 240], [3, 200], [200, 3], [7, 7]]) {
      const cells = line(from, to, 16);
      expect(cells[0]).toBe(from);
      expect(cells.at(-1)).toBe(to);
      cells.slice(1).forEach((cell, index) => {
        const before = cells[index];
        expect(Math.max(Math.abs((cell % 16) - (before % 16)), Math.abs(Math.floor(cell / 16) - Math.floor(before / 16)))).toBe(1);
      });
    }
  });

  it("mirrors in one or both directions", () => {
    expect(mirrored([0], 16, { x: true, y: false })).toEqual([0, 15]);
    expect(mirrored([0], 16, { x: false, y: true })).toEqual([0, 240]);
    expect(mirrored([0], 16, { x: true, y: true }).sort((a, b) => a - b)).toEqual([0, 15, 240, 255]);
  });

  it("fills only what is connected", () => {
    const data = blank(4);
    // A wall in the second column.
    for (const cell of [1, 5, 9, 13]) data.set([9, 9, 9, 255], cell * 4);
    expect(area(data, 4, 0).sort((a, b) => a - b)).toEqual([0, 4, 8, 12]);
    expect(area(data, 4, 2)).toHaveLength(8);
    expect(area(data, 4, 1)).toHaveLength(4);
  });

  it("finds the colours in use and writes whole runs", () => {
    const data = blank(3);
    for (const cell of [0, 1, 2, 3]) data.set([10, 20, 30, 255], cell * 4);
    data.set([255, 255, 255, 255], 4 * 4);
    expect(coloursOf(data).map(cssColour)).toEqual(["#0a141e", "#ffffff"]);
    expect(runsOf(data, 3)).toEqual([
      { colour: packedHex("#0a141e"), d: "M0 0h3v1H0zM0 1h1v1H0z" },
      { colour: packedHex("#ffffff"), d: "M1 1h1v1H1z" },
    ]);
  });
});
