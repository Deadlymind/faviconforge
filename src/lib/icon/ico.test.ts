import { describe, expect, it } from "vitest";
import { decodeIco, encodeIco, largestOf } from "./ico";
import { oldIcon } from "./sample";

const picture = (width: number, height = width) => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let cell = 0; cell < width * height; cell++) data.set([(cell * 7) & 255, (cell * 13) & 255, (cell * 29) & 255, cell % 3 ? 255 : cell % 2 ? 90 : 0], cell * 4);
  return { width, height, data };
};

describe("writing and reading ICO files", () => {
  it("gives back every pixel of every size", () => {
    const pictures = [picture(16), picture(32), picture(48)];
    const entries = decodeIco(encodeIco(pictures));
    expect(entries.map(({ width, height, bits }) => [width, height, bits])).toEqual([[16, 16, 32], [32, 32, 32], [48, 48, 32]]);
    entries.forEach(({ pixels }, index) => {
      const { data } = pictures[index];
      for (let at = 0; at < data.length; at += 4) if (data[at + 3]) expect(Array.from((pixels ?? []).slice(at, at + 4))).toEqual(Array.from(data.slice(at, at + 4)));
    });
  });

  it("writes the table of contents that Windows expects", () => {
    const bytes = encodeIco([picture(16), picture(48)]);
    const view = new DataView(bytes.buffer);
    expect([view.getUint16(0, true), view.getUint16(2, true), view.getUint16(4, true)]).toEqual([0, 1, 2]);
    // Every picture starts where the one before it ends, and the last one ends with the file.
    const [first, second] = [6, 22].map((entry) => ({ size: view.getUint32(entry + 8, true), at: view.getUint32(entry + 12, true) }));
    expect(first.at).toBe(38);
    expect(second.at).toBe(first.at + first.size);
    expect(second.at + second.size).toBe(bytes.length);
    // Twice the height: the mask lies under the picture.
    expect(view.getInt32(first.at + 8, true)).toBe(32);
  });

  it("reads old files with sixteen colours and a mask", () => {
    const entries = decodeIco(oldIcon().bytes);
    expect(entries.map(({ width, bits }) => [width, bits])).toEqual([[32, 4], [16, 4]]);
    const { pixels } = entries[0];
    expect(pixels?.[3]).toBe(0);
    expect(Array.from((pixels ?? []).slice((5 * 32 + 5) * 4, (5 * 32 + 5) * 4 + 4))).toEqual([0, 0, 128, 255]);
  });

  it("says no to other files, and keeps going when one picture is cut off", () => {
    expect(() => decodeIco(new Uint8Array([1, 2, 3, 4, 5, 6, 7]))).toThrow();
    const whole = encodeIco([picture(16), picture(32)]);
    const cut = decodeIco(whole.slice(0, whole.length - 900));
    expect(cut[0].pixels).toBeDefined();
    expect(cut[1].problem).toBeTruthy();
    expect(largestOf(whole)?.width).toBe(32);
  });

  it("refuses pictures an ICO cannot hold", () => {
    expect(() => encodeIco([])).toThrow();
    expect(() => encodeIco([picture(257, 16)])).toThrow();
    expect(() => encodeIco([picture(16, 257)])).toThrow();
    expect(() => encodeIco([{ width: 16, height: 16, data: new Uint8Array(4) }])).toThrow();
  });
});
