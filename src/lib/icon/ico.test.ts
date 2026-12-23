import { describe, expect, it } from "vitest";
import { decodeIco, encodeIco, largestOf } from "./ico";
import { oldIcon } from "./sample";

const picture = (width: number, height = width) => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let cell = 0; cell < width * height; cell++) data.set([(cell * 7) & 255, (cell * 13) & 255, (cell * 29) & 255, cell % 3 ? 255 : cell % 2 ? 90 : 0], cell * 4);
  return { width, height, data };
};

/** An icon of 16 × 16 pixels that are all the same, as other programs write it: any depth, any order of the colours. */
function foreign(bits: 16 | 32, value: number, masks: readonly number[] = [], header = 40) {
  const table = header === 40 ? masks.length * 4 : 0;
  const length = header + table + (16 * bits * 16) / 8 + 64;
  const bytes = new Uint8Array(22 + length);
  const view = new DataView(bytes.buffer);
  bytes.set([0, 0, 1, 0, 1, 0, 16, 16, 0, 0, 1, 0, bits, 0]);
  view.setUint32(14, length, true);
  view.setUint32(18, 22, true);
  view.setUint32(22, header, true);
  view.setInt32(26, 16, true);
  view.setInt32(30, 32, true);
  view.setUint16(34, 1, true);
  view.setUint16(36, bits, true);
  view.setUint32(38, masks.length ? 3 : 0, true);
  masks.forEach((mask, index) => view.setUint32(62 + index * 4, mask, true));
  for (let cell = 0, at = 22 + header + table; cell < 256; cell++, at += bits / 8) {
    if (bits === 16) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
  }
  return Array.from(decodeIco(bytes)[0].pixels?.slice(0, 4) ?? []);
}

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

  it("reads the colours in the order in which the file says they are", () => {
    // 5, 6 and 5 bits. The largest number that fits is always the full colour, and 16 of 31 are 132 of 255.
    const wide = [0xf800, 0x07e0, 0x001f];
    expect([0xf800, 0x07e0, 0x001f, 0x8000].map((value) => foreign(16, value, wide))).toEqual([[255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255], [132, 0, 0, 255]]);
    // Without a word about it there are 5 bits for each.
    expect(foreign(16, 0x03e0)).toEqual([0, 255, 0, 255]);
    // Red first in memory, where Windows has blue.
    expect(foreign(32, 0x80ff0000, [0xff, 0xff00, 0xff0000])).toEqual([0, 0, 255, 128]);
    expect(foreign(32, 0x80ff0000)).toEqual([255, 0, 0, 128]);
    // The longer head has a mask for the transparency as well.
    expect(foreign(32, 0x0000ff80, [0xff000000, 0xff0000, 0xff00, 0xff], 108)).toEqual([0, 0, 255, 128]);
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
