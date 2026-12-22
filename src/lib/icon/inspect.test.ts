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
      ["{file} is really a {kind} file", "{file} has another size than its name", "A picture in {file} is not square", "{file} is not valid", "{file} names files that are not here", "{file} is damaged"].sort(),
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
    expect(readTags(`<LINK REL='apple-touch-icon' HREF='/a.png'><link href="b.svg" rel="icon"><link rel="stylesheet" href="c.css">`)).toEqual(["/a.png", "b.svg"]);
  });
});
