// The parts of the engine that decide without drawing: layout, colours, letters, tags and saved work.
import { describe, expect, it } from "vitest";
import { glance, groundFor } from "./bring";
import { contrastRatio, hexToRgb, normalizeHex, partnerOf } from "./color";
import { resolveLayout, MASKABLE_SAFE_RADIUS, variantForSize } from "./layout";
import { directionOf, graphemes, isEmoji, readTyped } from "./letters";
import { nightOf } from "./night";
import { packedHex, paint, untouched } from "./pixels";
import { presets, withPreset } from "./presets";
import { bestFit } from "./snap";
import { buildHtmlSnippet, buildInlineSnippet, buildManifest, buildNextManifest, buildSitesSnippet, normalizeBasePath, normalizeStart, themeOf } from "./snippets";
import { asTouches, markFromPixels, workFrom } from "./take-over";
import type { Sheet } from "./sheet";
import { defaultDesign, defaultWebApp, type Picture } from "./types";
import { changed, emptyWork, packWork, readAddress, readWork, sameIcon, sameMark, unpackWork } from "./work";

/** A picture as it is. In the app it is drawn once more first, which needs a browser. */
const asIs = async (picture: Picture): Promise<Picture> => picture;

describe("layout", () => {
  it("keeps the mark of a maskable icon inside the safe zone, wherever it was moved", () => {
    for (const scale of [20, 62, 140]) {
      for (const [offsetX, offsetY] of [[0, 0], [40, 40], [-40, 12]]) {
        const { box, cx, cy, bg, shape } = resolveLayout({ ...defaultDesign, scale, offsetX, offsetY, bgMode: "transparent" }, "maskable");
        expect(Math.hypot(cx - 0.5, cy - 0.5) + (box * Math.SQRT2) / 2).toBeLessThanOrEqual(MASKABLE_SAFE_RADIUS + 1e-9);
        expect(bg.mode).toBe("solid");
        expect(shape).toBe("square");
      }
    }
  });

  it("uses the simpler design only where it was asked for", () => {
    const small = { ...defaultDesign.small, enabled: true, firstLetter: true };
    const design = { ...defaultDesign, text: "Fox", small };
    expect([16, 32, 48].map((size) => variantForSize(design, size))).toEqual(["small", "standard", "standard"]);
    expect(resolveLayout(design, "small").text).toBe("F");
    expect(resolveLayout(design, "standard").text).toBe("Fox");
  });
});

describe("lining up with the grid", () => {
  // A bar with its middle at 5.9 px across, drawn on any finer grid.
  const bar = (scale: number, over: number, dx: number, dy: number, width = 3) => {
    const wide = 16 * over;
    const cover = (cell: number, from: number, to: number) => Math.max(0, Math.min((cell + 1) / over, to) - Math.max(cell / over, from)) * over;
    const middle = 5.9 + dx;
    const half = (width / 2) * scale;
    const ink = new Uint8Array(wide * wide);
    for (let y = 0; y < wide; y++) for (let x = 0; x < wide; x++) ink[y * wide + x] = Math.round(255 * cover(x, middle - half, middle + half) * cover(y, 3 + dy, 12 + dy));
    return ink;
  };

  it("moves a blurred bar onto whole pixels", () => {
    const fit = bestFit(bar, 16);
    expect(fit.before).toBeGreaterThan(0.2);
    expect(fit.soft).toBeLessThan(0.05);
    expect(Math.abs(fit.dx)).toBeLessThanOrEqual(0.7);
  });

  it("makes a bar a little wider when that is what it takes", () => {
    const fit = bestFit((scale, over, dx, dy) => bar(scale, over, dx, dy, 2.8), 16);
    expect(fit.scale).toBeGreaterThan(1.04);
    expect(fit.scale).toBeLessThan(1.11);
    expect(fit.soft).toBeLessThan(0.05);
  });

  it("leaves alone what is sharp already", () => {
    const sharp = (scale: number, over: number, dx: number, dy: number) => bar(scale, over, dx - 0.4, dy);
    expect(bestFit(sharp, 16)).toMatchObject({ scale: 1, dx: 0, dy: 0 });
  });
});

describe("colours", () => {
  it("reads hex colours as people write them", () => {
    expect(["#ABC", " e8481c ", "#12345", "red"].map(normalizeHex)).toEqual(["#aabbcc", "#e8481c", null, null]);
  });

  it("knows a change from none, and another mark from another look", () => {
    expect(changed(defaultDesign, { text: "F", dark: { ...defaultDesign.dark } })).toBe(defaultDesign);
    expect(changed(defaultDesign, { text: "K" })).toEqual({ ...defaultDesign, text: "K" });
    expect(sameMark(defaultDesign, { ...defaultDesign, emoji: "🦊", bgColor: "#000000", scale: 90 })).toBe(true);
    expect(sameMark(defaultDesign, { ...defaultDesign, text: "K" })).toBe(false);
    expect(sameMark(defaultDesign, { ...defaultDesign, source: "emoji" })).toBe(false);
  });

  it("begins with the first preset, and has a gradient ready for each of them", () => {
    expect(withPreset(defaultDesign, presets[0])).toEqual(defaultDesign);
    for (const { light, dark } of presets.filter(({ light: { bgMode } }) => bgMode !== "transparent")) {
      expect(light.bgColor2).not.toBe(light.bgColor);
      if (dark.bgMode === "solid" && light.bgMode === "solid") expect(dark.bgColor2).not.toBe(dark.bgColor);
    }
    // A light colour gets a darker partner, a dark one a lighter.
    expect(contrastRatio(hexToRgb(partnerOf("#ffffff")), [0, 0, 0])).toBeLessThan(21);
    expect(contrastRatio(hexToRgb(partnerOf("#000000")), [0, 0, 0])).toBeGreaterThan(1.5);
  });

  it("makes dark colours that can be read", () => {
    for (const bgColor of ["#0b57d0", "#000000", "#ffffff", "#7a0000", "#fce803"]) {
      const night = nightOf({ ...defaultDesign, bgColor });
      expect(contrastRatio(hexToRgb(night.bgColor), hexToRgb(night.textColor)), bgColor).toBeGreaterThanOrEqual(4.5);
    }
    // A ready-made pair brings the dark colours that belong to it.
    for (const preset of presets) expect(nightOf(withPreset(defaultDesign, preset))).toEqual(preset.dark);
  });
});

describe("letters", () => {
  it("counts what people see as one", () => {
    expect(graphemes("a👩‍🚀é")).toHaveLength(3);
    expect(["👩‍🚀", "❤️", "🇵🇱", "a", "7", "©"].map(isEmoji)).toEqual([true, true, true, false, false, false]);
  });

  it("reads the field on the home page", () => {
    expect(readTyped("Fox")).toEqual({ typed: { text: "Fox" }, cut: false });
    // Nothing is left out in silence.
    expect(readTyped("Foxy")).toEqual({ typed: { text: "Fox" }, cut: true });
    expect(readTyped("F🦊")).toEqual({ typed: { emoji: "🦊" }, cut: false });
    expect(readTyped("🦊🐙")).toEqual({ typed: { emoji: "🐙" }, cut: false });
    expect(readTyped("")).toEqual({ typed: { text: "" }, cut: false });
  });

  it("a name is read from the side of its first letter", () => {
    expect(["Ducks", "24 Ducks", "بطة Ducks", "«٢٤ بطة»", "אווז", "Ducks بطة", "", "123", "🦆"].map(directionOf)).toEqual(["ltr", "ltr", "rtl", "rtl", "rtl", "ltr", "ltr", "ltr", "ltr"]);
  });
});

describe("tags and manifests", () => {
  const app = { ...defaultWebApp, name: 'Ducks & "Drakes"', basePath: "assets/icons" };
  const site = { app, design: defaultDesign };
  type Manifest = { name: string; short_name: string; start_url: string; theme_color: string; icons: { src: string; purpose: string }[] };
  const manifestOf = (change: Partial<typeof app>) => JSON.parse(buildManifest({ ...site, app: { ...app, ...change } })) as Manifest;
  it("writes one tag per file, with the folder and safe quotes", () => {
    const html = buildHtmlSnippet({ ...site, app: { ...app, basePath: '/a"b/' } }, true);
    expect(html).not.toContain('"b/fav');
    expect(html.match(/<link/g)).toHaveLength(6);
    // Only without an SVG may the ICO say that it has the size of a tab: Chrome would take it.
    expect(html).toContain('favicon.ico" sizes="32x32"');
    expect(buildHtmlSnippet(site, false)).not.toContain("svg");
    expect(buildHtmlSnippet(site, false)).toContain('favicon.ico" sizes="16x16 32x32 48x48"');
  });
  it("keeps the manifest on the site itself when the icons lie on another one", () => {
    const html = buildHtmlSnippet({ ...site, app: { ...app, basePath: "https://cdn.example/x" } }, true);
    expect(html).toContain('<link rel="manifest" href="/site.webmanifest">');
    expect(html).toContain('href="https://cdn.example/x/favicon.svg"');
    expect(manifestOf({ basePath: "https://cdn.example/x" }).icons[0].src).toBe("https://cdn.example/x/icon-192.png");
    expect(buildHtmlSnippet(site, true)).toContain('<link rel="manifest" href="/assets/icons/site.webmanifest">');
  });
  it("gives the browser toolbar the colour of the icon, until somebody chooses one", () => {
    const with_ = (themeColor: string, bgMode: "solid" | "transparent") => ({ app: { ...app, themeColor }, design: { ...defaultDesign, bgColor: "#0a6c80", bgMode } });
    expect([with_("", "solid"), with_("", "transparent"), with_("#123456", "solid")].map(themeOf)).toEqual(["#0a6c80", "#ffffff", "#123456"]);
    expect(buildHtmlSnippet(with_("", "solid"), true)).toContain('<meta name="theme-color" content="#0a6c80">');
    expect(buildNextManifest(with_("", "solid"))).toContain('theme_color: "#0a6c80"');
    expect(manifestOf({}).theme_color).toBe("#e8481c");
  });
  it("starts an installed site where its owner says", () => {
    // Looked up against the address of the manifest, "?from=home" and "shop/" would lead into the folder of the icons.
    expect(["", "/", "shop/", " \\shop", "?from=home", "./", "https://a.example/b"].map(normalizeStart)).toEqual(["/", "/", "/shop/", "/shop", "/?from=home", "./", "https://a.example/b"]);
    expect(manifestOf({ startUrl: "shop/" }).start_url).toBe("/shop/");
    expect(buildNextManifest({ ...site, app: { ...app, startUrl: "shop/" } })).toContain('start_url: "/shop/"');
  });
  it("normalises folders", () => {
    expect(["", "icons", "/icons/", "https://cdn.example/x", "./img", " \\img\\icons"].map(normalizeBasePath)).toEqual(["/", "/icons/", "/icons/", "https://cdn.example/x/", "./img/", "/img/icons/"]);
  });
  it("writes valid manifests", () => {
    const manifest = manifestOf({});
    expect(manifest.name).toBe('Ducks & "Drakes"');
    expect(manifest.short_name).toBe(manifest.name);
    expect(manifest.icons[0].src).toBe("/assets/icons/icon-192.png");
    expect(manifest.icons.filter(({ purpose }) => purpose === "maskable")).toHaveLength(2);
    expect(manifestOf({ basePath: "./icons" }).icons[0].src).toBe("icon-192.png");
    expect(buildNextManifest(site)).toContain('name: "Ducks & \\"Drakes\\""');
  });
  it("puts a file into one line", () => {
    expect(buildInlineSnippet({ mime: "image/svg+xml", bytes: new TextEncoder().encode("<svg/>") })).toBe('<link rel="icon" href="data:image/svg+xml;base64,PHN2Zy8+">');
  });
  it("switches to the marked icons only on test sites", () => {
    const script = buildSitesSnippet(["staging", "local"]);
    const body = script.replace(/<\/?script>/g, "");
    const run = (hostname: string) => {
      const link = { href: `https://${hostname}/icons/favicon.svg` };
      // A page may have a name "folder" of its own. Twice the same one would be a mistake that stops all of it.
      const page = "const folder = 1;";
      new Function("location", "document", page + body)({ hostname }, { querySelectorAll: () => [link] });
      return link.href.slice(link.href.indexOf("/icons"));
    };
    expect(["example.com", "staging.example.com", "localhost", "[::1]", "127.0.0.1", "test.example.com"].map(run)).toEqual(["/icons/favicon.svg", "/icons/staging/favicon.svg", "/icons/local/favicon.svg", "/icons/local/favicon.svg", "/icons/local/favicon.svg", "/icons/staging/favicon.svg"]);
  });
});

describe("saved work", () => {
  it("reads what it wrote, with the picture and the painted pixels", async () => {
    const work = {
      ...emptyWork,
      app: { ...defaultWebApp, name: "Soup" },
      design: { ...defaultDesign, source: "image" as const, bgColor: "#0a6c80" },
      picture: { name: "folder/../logo.svg", blob: new Blob(["<svg/>"]) },
      touches: { 16: paint(untouched, 16, [3], packedHex("#123456")), 32: untouched },
    };
    const files = new Map((await packWork(work, asIs)).map(({ path, bytes }) => [path, new Uint8Array(bytes)]));
    expect([...files.keys()]).toEqual(["design/faviconforge.json", "design/logo.svg"]);
    const back = unpackWork(files);
    expect(back?.design).toEqual(work.design);
    expect(back?.app).toEqual(work.app);
    expect(back?.touches).toEqual(work.touches);
    expect(back?.picture?.name).toBe("logo.svg");
    expect(await back?.picture?.blob.text()).toBe("<svg/>");
    // Letters took its place: nobody who gets the ZIP should find the picture in it.
    const aside = await packWork({ ...work, design: { ...work.design, source: "text" } }, asIs);
    expect(aside.map(({ path }) => path)).toEqual(["design/faviconforge.json"]);
    expect(new TextDecoder().decode(aside[0].bytes)).not.toContain("logo");
  });

  it("takes nothing on trust", () => {
    const strange = readWork({ design: { bgColor: "javascript:", scale: 9999, text: "x".repeat(99), shape: "star", small: { upTo: 64 }, marks: { sites: [{ id: "local", letter: "LOCAL" }] } }, touches: { 16: [1, 2, 3] }, picture: { blob: "no" } });
    expect(strange.design).toMatchObject({ bgColor: defaultDesign.bgColor, scale: 140, text: "xxxxxx", shape: "rounded" });
    expect(strange.design.small.upTo).toBe(16);
    expect(strange.design.marks.sites[1].letter).toBe("LOC");
    expect(strange.touches[16]).toBe(untouched);
    expect(strange.picture).toBeNull();
    for (const nothing of [null, 5, "x", [], undefined]) expect(readWork(nothing)).toBe(emptyWork);
    expect(unpackWork(new Map([["design/faviconforge.json", new TextEncoder().encode("{")]]))).toBeNull();
  });

  it("knows the beginning when it sees it, so that starting over leaves nothing behind", () => {
    const stored: unknown = JSON.parse(JSON.stringify(emptyWork));
    expect(readWork(stored)).toBe(emptyWork);
    expect(readWork({ ...emptyWork, app: { ...defaultWebApp, name: "Soup" } })).not.toBe(emptyWork);
    expect(readWork({ ...emptyWork, touches: { 16: paint(untouched, 16, [0], 0), 32: untouched } })).not.toBe(emptyWork);
  });

  it("tells whether two works are the same icon", () => {
    const work = { ...emptyWork, design: { ...emptyWork.design, text: "K" } };
    // What was stored and read again is another object, and its site may have another name.
    const again = readWork({ ...structuredClone(work), app: { name: "Soup of the Day" } });
    expect(again).not.toBe(work);
    expect(sameIcon(work, again)).toBe(true);
    expect(sameIcon(work, emptyWork)).toBe(false);
    expect(sameIcon(work, { ...work, touches: { ...work.touches, 16: Array.from({ length: 256 }, () => 255) } })).toBe(false);
  });

  it("reads letters and colours from the address", () => {
    expect(readAddress("?text=K&bg=0a6c80&ink=fff")).toEqual({ source: "text", text: "K", bgColor: "#0a6c80", bgMode: "solid", textColor: "#ffffff" });
    expect(readAddress("?emoji=🦊&bg=112233&bg2=445566")).toMatchObject({ source: "emoji", emoji: "🦊", bgMode: "gradient", bgColor2: "#445566" });
    expect(readAddress("?utm_source=duck&bg=nope")).toBeNull();
  });
});

describe("pictures that are brought along", () => {
  const tile = (size: number, paintCell: (x: number, y: number) => readonly number[]) => {
    const data = new Uint8ClampedArray(size * size * 4);
    for (let cell = 0; cell < size * size; cell++) data.set(paintCell(cell % size, Math.floor(cell / size)), cell * 4);
    return data;
  };
  it("takes the colour of the edge as the ground for phones", () => {
    const look = glance(tile(32, (x, y) => (x > 8 && x < 20 && y > 8 && y < 20 ? [255, 255, 255, 255] : [10, 108, 128, 255])), 32);
    expect(look).toEqual({ edge: "#0a6c80", pale: false });
    expect(groundFor(look, defaultDesign)).toMatchObject({ bgMode: "solid", bgColor: "#0a6c80", scale: 100 });
  });
  it("shows a cut-out mark without our orange, unless it would vanish", () => {
    const mark = (colour: readonly number[]) => glance(tile(32, (x, y) => (Math.hypot(x - 16, y - 16) < 10 ? colour : [0, 0, 0, 0])), 32);
    expect(groundFor(mark([20, 20, 90, 255]), defaultDesign)).toMatchObject({ bgMode: "transparent", shape: "square" });
    expect(groundFor(mark([255, 255, 255, 255]), defaultDesign)).toEqual({});
    // Colours that somebody has chosen stay.
    expect(groundFor(mark([20, 20, 90, 255]), { ...defaultDesign, bgColor: "#123456" })).toEqual({});
  });
  it("turns painted pixels into a mark at the same place", () => {
    const ember = [232, 72, 28, 255] as const;
    const data = tile(16, (x, y) => (x >= 4 && x < 8 && y >= 3 && y < 12 ? [255, 255, 255, 255] : x === 0 && y === 0 ? [232, 72, 28, 90] : ember));
    const sheet = { layout: () => resolveLayout(defaultDesign, "standard") } as unknown as Sheet;
    const mark = markFromPixels(data, 16, sheet);
    // Nine pixels wide, in the middle of 4 to 8 across and 3 to 12 down.
    expect(mark?.place).toEqual({ scale: 56.25, offsetX: -9.375, offsetY: -3.125 });
    expect(mark?.svg).toContain('fill="#ffffff"');
    expect(mark?.svg).not.toContain("e8481c");
    expect(markFromPixels(tile(16, () => ember), 16, sheet)).toBeNull();
  });
  it("keeps the small pictures of an old icon as they are", () => {
    const small = tile(16, (x, y) => [x, y, 0, x === y ? 0 : 255]);
    const work = workFrom({ name: "old.png", blob: new Blob([]), small: { 16: small }, edge: "#000080" });
    expect(work.touches[16]).toEqual(asTouches(small, 16));
    expect(work.touches[32]).toBe(untouched);
    expect(work.design).toMatchObject({ source: "image", bgColor: "#000080", scale: 100 });
  });
});
