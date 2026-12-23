import { describe, expect, it } from "vitest";
import { encodeIco } from "./ico";
import { bestSource, front, inspect, pictureKind, readManifest, readTags, type Seen } from "./inspect";
import { oldIcon } from "./sample";

const bytes = (text: string) => new Uint8Array(new TextEncoder().encode(text));
const blank = (side: number) => ({ width: side, height: side, data: new Uint8Array(side * side * 4).fill(255) });
/** The head of a PNG and its end: that is all that is read of it. */
function png(width: number, height = width) {
  const data = new Uint8Array(45);
  data.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  data.set([0x49, 0x45, 0x4e, 0x44], 37);
  const view = new DataView(data.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  data.set([8, 6], 24);
  return data;
}
const found = (report: ReturnType<typeof inspect>) => report.needs.filter((need) => need.found).map(({ id }) => id);
const problems = (report: ReturnType<typeof inspect>) => report.problems.map(({ title }) => title);

/** An icon file with several bitmaps of one colour, in 4, 8 or 32 bits, as programs for Windows still write them. */
function layered(pictures: readonly (readonly [side: number, bits: 4 | 8 | 32])[]) {
  const parts = pictures.map(([side, bits]) => {
    const colours = bits === 32 ? 0 : 2 ** bits;
    const part = new Uint8Array(40 + colours * 4 + (side * bits * side) / 8 + 4 * Math.ceil(side / 32) * side);
    const view = new DataView(part.buffer);
    view.setUint32(0, 40, true);
    view.setInt32(4, side, true);
    view.setInt32(8, side * 2, true);
    view.setUint16(12, 1, true);
    view.setUint16(14, bits, true);
    return { side, bits, part };
  });
  const bytes = new Uint8Array(6 + 16 * parts.length + parts.reduce((sum, { part }) => sum + part.length, 0));
  const view = new DataView(bytes.buffer);
  bytes.set([0, 0, 1, 0, parts.length]);
  let at = 6 + 16 * parts.length;
  parts.forEach(({ side, bits, part }, index) => {
    bytes.set([side, side, 0, 0, 1, 0, bits], 6 + 16 * index);
    view.setUint32(14 + 16 * index, part.length, true);
    view.setUint32(18 + 16 * index, at, true);
    bytes.set(part, at);
    at += part.length;
  });
  return bytes;
}

describe("looking into icon files", () => {
  it("knows pictures by what they are, not by their names", () => {
    expect(pictureKind({ name: "favicon.ico", bytes: png(16) })).toBe("png");
    expect(pictureKind({ name: "x", bytes: bytes('<?xml version="1.0"?><svg viewBox="0 0 4 4"/>') })).toBe("svg");
    expect(pictureKind({ name: "x.png", bytes: bytes("hello world") })).toBeNull();
  });

  it("finds both pictures of an old file, and what is missing today", () => {
    const report = inspect([oldIcon()]);
    expect(report.pictures.map(({ width }) => width)).toEqual([16, 32]);
    expect(found(report)).toEqual(["16", "32"]);
    expect(problems(report)).toEqual(["The pictures have at most {colours} colours"]);
    expect(bestSource(report.pictures)?.width).toBe(32);
  });

  it("is content with a whole set", () => {
    const report = inspect([
      { name: "favicon.ico", bytes: encodeIco([blank(16), blank(32), blank(48)]) },
      { name: "favicon.svg", bytes: bytes('<svg viewBox="0 0 512 512"/>') },
      { name: "apple-touch-icon.png", bytes: png(180) },
      { name: "icon-maskable-192.png", bytes: png(192) },
      { name: "icon-maskable-512.png", bytes: png(512) },
      { name: "icon-192.png", bytes: png(192) },
      { name: "icon-512.png", bytes: png(512) },
      { name: "site.webmanifest", bytes: bytes(JSON.stringify({ name: "x", icons: [{ src: "/icon-512.png", sizes: "512x512" }] })) },
      { name: "head.html", bytes: bytes('<link rel="icon" href="/favicon.svg?v=2"><link rel="icon" href="data:image/png;base64,AAAA">') },
    ]);
    expect(report.needs.map((need) => need.found?.file)).toEqual(["favicon.ico", "favicon.ico", "favicon.ico", "favicon.svg", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png"]);
    expect(report.problems).toEqual([]);
    expect(front(report)?.file).toBe("icon-512.png");
  });

  it("does not take one kind of icon for another", () => {
    const report = inspect([
      { name: "icon-maskable-512.png", bytes: png(512) },
      { name: "icon-maskable-192.png", bytes: png(192) },
      { name: "logo.svg", bytes: bytes('<svg viewBox="0 0 512 512"/>') },
    ]);
    expect(found(report)).toEqual(["svg", "maskable"]);
    // A drawing is a better start than a picture of the same size.
    expect(bestSource(report.pictures)?.kind).toBe("svg");
    expect(front(inspect([{ name: "icon-maskable-512.png", bytes: png(512) }]))?.width).toBe(512);
  });

  it("names what is wrong", () => {
    const report = inspect([
      { name: "favicon.ico", bytes: png(32) },
      { name: "icon-192x192.png", bytes: png(150) },
      { name: "wide.png", bytes: png(120, 60) },
      { name: "site.webmanifest", bytes: bytes("{ not json") },
      { name: "index.html", bytes: bytes('<link rel="shortcut icon" href="/img/gone.png">') },
      { name: "broken.ico", bytes: new Uint8Array([0, 0, 1, 0, 9, 0, 1]) },
    ]);
    expect(problems(report).sort()).toEqual(
      ["{file} has the wrong ending", "{file} has another size than its name", "A picture in {file} is not square", "{file} is not valid", "{file} names files that are not here", "{file} is damaged"].sort(),
    );
    expect(report.problems.find(({ id }) => id === "absent index.html")?.values?.names).toBe("gone.png");
  });

  it("believes what was drawn, not what the head of a file promises", () => {
    const files = [
      { name: "favicon-16x16.png", bytes: png(16) },
      { name: "icon-192.png", bytes: png(192) },
      { name: "icon-512.webp", bytes: bytes("RIFF....WEBPVP8 ") },
    ];
    // Without a look at it nobody knows how large the third one is.
    expect(found(inspect(files))).toEqual(["16", "192"]);
    const report = inspect(files, new Map<string, Seen>([["favicon-16x16.png", { width: 16, height: 16 }], ["icon-192.png", "nothing"], ["icon-512.webp", { width: 512, height: 512 }]]));
    expect(found(report)).toEqual(["16", "512"]);
    expect(report.problems).toHaveLength(1);
    expect(report.problems[0]).toMatchObject({ title: "A picture in {file} is damaged", values: { file: "icon-192.png", width: 192 } });
    expect(bestSource(report.pictures)?.file).toBe("icon-512.webp");
  });

  it("notices a picture that was cut off, although its head is fine", () => {
    const report = inspect([{ name: "icon-192.png", bytes: png(192).slice(0, 40) }]);
    expect(problems(report)).toEqual(["A picture in {file} is damaged"]);
    expect(found(report)).toEqual([]);
  });

  it("notices that a drawing is not square either", () => {
    expect(problems(inspect([{ name: "logo.svg", bytes: bytes('<svg viewBox="0 0 300 100"/>') }]))).toEqual(["A picture in {file} is not square"]);
    // This one gives no size at all, and that is nothing to blame it for.
    expect(problems(inspect([{ name: "logo.svg", bytes: bytes("<svg><path/></svg>") }]))).toEqual([]);
  });

  it("takes the icon at the root of the site, not the marked one of a test site", () => {
    const report = inspect([
      { name: "staging/favicon-16x16.png", bytes: png(16) },
      { name: "favicon-16x16.png", bytes: png(16) },
    ]);
    expect(report.needs[0].found?.file).toBe("favicon-16x16.png");
  });

  it("finds a maskable icon by its manifest", () => {
    const report = inspect([
      { name: "big.png", bytes: png(512) },
      { name: "manifest.json", bytes: bytes(JSON.stringify({ icons: [{ src: "big.png", purpose: "any maskable" }] })) },
    ]);
    expect(report.needs.find(({ id }) => id === "maskable")?.found?.file).toBe("big.png");
  });

  it("reads manifests and tags that were written by hand", () => {
    expect(readManifest('{"icons":[{"src":"a.png"},null,7]}')).toEqual([{ src: "a.png", sizes: "", purpose: "any" }]);
    expect(readManifest('{"compilerOptions":{}}')).toBeNull();
    expect(readTags(`<LINK REL='apple-touch-icon' HREF='/a.png'><link href="b.svg" rel="icon"><link rel="stylesheet" href="c.css">`)).toEqual([{ src: "/a.png", sizes: "" }, { src: "b.svg", sizes: "" }]);
    expect(readTags('<link rel=icon href=/favicon.ico sizes=32x32>\n<link\n  rel="shortcut icon"\n  data-href="no.png"\n  href="yes.png">')).toEqual([{ src: "/favicon.ico", sizes: "32x32" }, { src: "yes.png", sizes: "" }]);
  });

  it("takes the best version when a size is there more than once", () => {
    const report = inspect([{ name: "app.ico", bytes: layered([[16, 4], [16, 32], [32, 32], [32, 8]]) }]);
    expect(report.needs.slice(0, 2).map(({ found: one }) => one?.bits)).toEqual([32, 32]);
    expect([front(report)?.bits, bestSource(report.pictures)?.bits]).toEqual([32, 32]);
    // The versions with few colours are there for old screens, so nothing is wrong with them.
    expect(report.problems).toEqual([]);
    const mixed = inspect([{ name: "app.ico", bytes: layered([[16, 8], [32, 32]]) }]);
    expect(mixed.problems).toMatchObject([{ title: "Some of the pictures have at most {colours} colours", values: { colours: 256 } }]);
  });

  it("compares the sizes in tags and manifests with the pictures", () => {
    const icons = [{ src: "/icon-512.png", sizes: "512x512" }, { src: "/icon-512.png", sizes: "512x512", purpose: "maskable" }, { src: "favicon.ico", sizes: "64x64 32X32 16x16" }];
    const report = inspect([
      { name: "icon-512.png", bytes: png(256) },
      { name: "favicon.ico", bytes: encodeIco([blank(16), blank(32)]) },
      { name: "manifest.json", bytes: bytes(JSON.stringify({ icons })) },
      { name: "index.html", bytes: bytes('<link rel="icon" sizes="any" href="favicon.ico"><link rel="icon" sizes="32x32" href="favicon.ico"><link rel="icon" sizes="32x32" href="https://a.example/other.png">') },
    ]);
    expect(problems(report)).toEqual(["{file} gives a wrong size", "{file} gives a wrong size"]);
    expect(report.problems.map(({ values }) => values)).toEqual([
      { file: "manifest.json", name: "icon-512.png", sizes: "512x512", width: 256, height: 256 },
      { file: "manifest.json", name: "favicon.ico", sizes: "64x64", width: 32, height: 32 },
    ]);
  });

  it("goes by what is inside, whatever the name says", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0, 180, 0, 180, 3, 1, 17, 0, 2, 17, 1, 3, 17, 1, 0xff, 0xd9]);
    const report = inspect([
      { name: "apple-touch-icon.png", bytes: jpeg },
      { name: "icon-60x60@2x.png", bytes: png(120) },
      { name: "icon-60x60@3x.png", bytes: png(120) },
    ]);
    expect(report.problems).toMatchObject([
      { title: "{file} has the wrong ending", values: { file: "apple-touch-icon.png", kind: "JPEG" } },
      { title: "{file} has another size than its name", values: { file: "icon-60x60@3x.png", width: 120 } },
    ]);
    expect(report.needs.find(({ id }) => id === "180")?.found?.kind).toBe("jpeg");
  });
});
