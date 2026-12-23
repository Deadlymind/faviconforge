// The 16 px check. It looks at the pixels that are really in the files, not at the design.
import { contrastRatio, hexToRgb, mixRgb, type Rgb } from "./color";
import { getFontChoice, heaviestWeight } from "./fonts";
import { gradientLine, resolveLayout, type Layout } from "./layout";
import { countGraphemes } from "./letters";
import { colourOf, type Dyes, groundTouch, inkTouch, unpacked, type Touches } from "./pixels";
import { canvasImageData, renderIcon } from "./render";
import { makeSheet, type Sheet } from "./sheet";
import type { IconDesign, SmallVariant } from "./types";

/** A choice in the design that takes care of a problem. */
export type Fix = "firstLetter" | "noPadding" | "noBorder" | "bolder" | "snap";

interface Issue {
  id: "empty" | "chars" | "small" | "thin" | "contrast" | "detail" | "faint" | "border" | "soft" | "night";
  /** "warn" makes the icon hard to read at 16 px; "tip" is worth knowing but not blocking. */
  severity: "warn" | "tip";
  title: string;
  detail: string;
  /** Numbers for the placeholders in the title and the detail. */
  values?: Record<string, string | number>;
  fix?: Fix;
}

export interface Crispness {
  issues: Issue[];
  /** True when nothing makes the 16 px icon hard to read. */
  readable: boolean;
  /** Fixes worth switching on, in order. */
  suggested: Fix[];
  /** Size of the mark at 16 px, in whole pixels. */
  width: number;
  height: number;
  /** Pixels of the mark, and how many of them are neither full nor empty. */
  ink: number;
  soft: number;
  /** Contrast between the mark and what is behind it, 1 to 21. */
  contrast: number;
}

const size = 16;
const lightTab: Rgb = [255, 255, 255];
const darkTab: Rgb = [32, 33, 36];

/** The colour of the background at the middle of a pixel. Null where the icon has none. */
export function groundAt(layout: Layout, cell: number): Rgb | null {
  const { bg } = layout;
  if (bg.mode === "transparent") return null;
  if (bg.mode === "solid") return hexToRgb(bg.color);
  const { x1, y1, x2, y2 } = gradientLine(bg.angle, size);
  const x = (cell % size) + 0.5;
  const y = Math.floor(cell / size) + 0.5;
  const along = ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2);
  return mixRgb(hexToRgb(bg.from), hexToRgb(bg.to), Math.min(1, Math.max(0, along)));
}

/** The mark with the pixels painted by hand: one that stands out from the background belongs to it. */
function withTouches(ink: Uint8ClampedArray, touches: Touches, layout: Layout, dyes: Dyes): Uint8ClampedArray {
  if (!touches.length) return ink;
  const out = ink.slice();
  touches.forEach((touch, cell) => {
    if (touch === null) return;
    // The colour of the letters, or a part of it.
    if (touch <= groundTouch && touch >= inkTouch) {
      const [r, g, b] = unpacked(dyes.ink);
      out.set([r, g, b, groundTouch - touch], cell * 4);
      return;
    }
    const [r, g, b, a] = unpacked(colourOf(touch, cell, dyes));
    const behind = groundAt(layout, cell);
    const part = a > 127 && (!behind || contrastRatio([r, g, b], behind) >= 1.35);
    out.set(part ? [r, g, b, 255] : [0, 0, 0, 0], cell * 4);
  });
  return out;
}

const share = (values: number[], at: number): number => values.sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * at))] ?? 21;

/**
 * Inspect the 16 px icon that would actually ship (the simplified one when
 * it is switched on) and report what makes it hard to read. `tabs` are the
 * browser themes in which this version is seen.
 */
export function analyzeCrispness(sheet: Sheet, tabs: "both" | "light" | "dark" = "both"): Crispness {
  const { design, touches } = sheet.look;
  const layout = sheet.layout("tab", size);
  const issues: Issue[] = [];
  const applied = (fix: keyof SmallVariant) => design.small.enabled && Boolean(design.small[fix]);
  const offer = (fix: "firstLetter" | "noPadding" | "noBorder" | "bolder"): Fix | undefined => (applied(fix) ? undefined : fix);
  const painted = touches[16].some((touch) => touch !== null);

  const content = withTouches(sheet.ink(16), touches[16], layout, sheet.dyes(16));
  let minX = size;
  let minY = size;
  let maxX = -1;
  let maxY = -1;
  let ink = 0;
  let solid = 0;
  let soft = 0;
  let alphaSum = 0;
  const pixels: { cell: number; colour: Rgb }[] = [];
  for (let cell = 0; cell < size * size; cell++) {
    const a = content[cell * 4 + 3];
    if (a <= 32) continue;
    ink++;
    if (a >= 200) solid++;
    if (a < 224) soft++;
    alphaSum += a;
    if (a >= 128) pixels.push({ cell, colour: [content[cell * 4], content[cell * 4 + 1], content[cell * 4 + 2]] });
    if (a <= 48) continue;
    minX = Math.min(minX, cell % size);
    maxX = Math.max(maxX, cell % size);
    minY = Math.min(minY, Math.floor(cell / size));
    maxY = Math.max(maxY, Math.floor(cell / size));
  }

  if (ink === 0 || maxX < 0) {
    const detail = design.source === "image" ? "Add an image to see how it holds up at 16 px." : design.source === "emoji" ? "Pick an emoji to see how it holds up at 16 px." : "Type a letter to see how it holds up at 16 px.";
    return { issues: [{ id: "empty", severity: "warn", title: "Nothing to draw yet", detail }], readable: false, suggested: [], width: 0, height: 0, ink: 0, soft: 0, contrast: 1 };
  }

  const width = maxX - minX + 1;
  const height = maxY - minY + 1;
  const coversTile = ink / (size * size) > 0.85;

  // 1. Too many characters.
  if (design.source === "text" && !painted) {
    const count = countGraphemes(layout.text);
    if (count >= 3) {
      issues.push({
        id: "chars",
        severity: "warn",
        title: "{count} characters do not fit in 16 pixels",
        detail: "Each letter is only about {wide} px wide. Try a single letter for a clearer icon.",
        values: { count, wide: Math.max(1, Math.round(width / count)) },
        fix: offer("firstLetter"),
      });
    }
  }

  // 2. The mark is small inside the tile.
  if (!coversTile && Math.max(width, height) <= 9) {
    issues.push({
      id: "small",
      severity: "warn",
      title: "The mark is only {width} × {height} px of the 16 px tile",
      detail: "Padding that looks balanced at 512 px leaves too few pixels for the mark itself in a browser tab.",
      values: { width, height },
      fix: offer("noPadding"),
    });
  }

  // 3. Strokes thinner than a pixel.
  if (design.source === "text" && solid / ink < 0.34) {
    const canGoBolder = heaviestWeight(design.fontId) > layout.weight;
    issues.push({
      id: "thin",
      severity: "warn",
      title: "Strokes are thinner than one pixel",
      detail: canGoBolder ? "Thin strokes are averaged into grey and look blurry. {font} has a heavier weight that holds up better." : "Thin strokes are averaged into grey and look blurry. A larger mark or a sturdier font holds up better.",
      values: { font: getFontChoice(design.fontId).label },
      fix: offer(canGoBolder ? "bolder" : "noPadding"),
    });
  }

  // 4. Contrast between the mark and what is behind it, pixel by pixel. Letters have one colour, so
  // nearly all of them have to stand out; pictures and emoji have many, there a good part is enough.
  const part = design.source === "text" && !painted ? 0.2 : 0.7;
  const against = (behind: (cell: number) => Rgb) => share(pixels.map(({ cell, colour }) => contrastRatio(colour, behind(cell))), part);
  let contrast: number;
  if (layout.bg.mode === "transparent") {
    const onLight = tabs === "dark" ? 21 : against(() => lightTab);
    const onDark = tabs === "light" ? 21 : against(() => darkTab);
    contrast = Math.min(onLight, onDark);
    if (contrast < 1.7) {
      issues.push({
        id: "contrast",
        severity: "warn",
        title: onLight < 1.7 ? "The mark fades into light browser tabs" : "The mark fades into dark browser tabs",
        detail: "With no background the icon sits directly on the tab colour, and browsers use both light and dark tabs. A background colour keeps it visible in both.",
      });
    }
  } else {
    contrast = against((cell) => groundAt(layout, cell) ?? lightTab);
    if (!coversTile && contrast < (design.source === "text" ? 2.2 : 2)) {
      issues.push({
        id: "contrast",
        severity: "warn",
        title: "Low contrast between mark and background",
        detail: "Only {ratio}:1. At this size only strong contrast survives. Aim for 3:1 or more by darkening one colour or lightening the other.",
        values: { ratio: contrast.toFixed(1) },
      });
    }
  }

  // 5. Detail that cannot survive 16 px (pictures only).
  if (design.source === "image" && sheet.assets.image && !painted) {
    // Average opacity of the mark's pixels: line art thinner than a pixel fades to a haze.
    const opacity = alphaSum / ink / 255;
    if (edgeDensity(sheet) > 0.36) {
      issues.push({
        id: "detail",
        severity: issues.some((issue) => issue.severity === "warn") ? "tip" : "warn",
        title: "Fine detail is lost at 16 px",
        detail: "Small text, textures and busy artwork blur together. A bold, simple mark with little padding reads best in a tab.",
        fix: offer("noPadding"),
      });
    } else if (opacity < 0.5) {
      issues.push({
        id: "faint",
        severity: "warn",
        title: "The lines are too thin for 16 px",
        detail: "Lines thinner than a pixel fade into a faint haze. Use a version of the mark with thicker strokes or filled shapes, and less padding.",
        fix: offer("noPadding"),
      });
    }
  }

  // 6. Hairline border.
  if (layout.border && layout.border.width * size < 1) {
    issues.push({
      id: "border",
      severity: "tip",
      title: "The border is thinner than one pixel at 16 px",
      detail: "It shows up as a faint, uneven edge. Small icons are cleaner without it.",
      fix: offer("noBorder"),
    });
  }

  // 7. Edges between two pixels. Only said when lining up really helps.
  if (!design.snap && !painted && !coversTile) {
    const fit = makeSheet({ ...sheet.look, design: { ...design, snap: true } }, sheet.assets).fit(16);
    if (fit && fit.before > 0.12 && fit.soft < fit.before * 0.8) {
      issues.push({
        id: "soft",
        severity: "tip",
        title: "Edges fall between two pixels",
        detail: "They are drawn as grey fringes. Moving the mark by less than a pixel makes most of them sharp.",
        fix: "snap",
      });
    }
  }

  const suggested: Fix[] = [];
  for (const { fix } of issues) if (fix && !suggested.includes(fix)) suggested.push(fix);
  return { issues, readable: !issues.some((issue) => issue.severity === "warn"), suggested, width, height, ink, soft, contrast };
}

/** The design with these problems taken care of. */
export function withFixes(design: IconDesign, fixes: readonly Fix[]): IconDesign {
  const small = { ...design.small };
  for (const fix of fixes) {
    if (fix === "snap") continue;
    small.enabled = true;
    small[fix] = true;
  }
  return { ...design, small, snap: design.snap || fixes.includes("snap") };
}

/**
 * How busy the picture is: the share of its pixels (at 64 px) that sit on an
 * edge. A bold, simple mark is mostly flat colour; a photo, a screenshot or a
 * logo with a tagline is edges nearly everywhere, and none of them survive
 * being shrunk to 16 px.
 */
function edgeDensity({ look, assets }: Sheet): number {
  const { design } = look;
  const layout = resolveLayout(design, design.small.enabled ? "small" : "standard");
  const wide = 64;
  const data = canvasImageData(renderIcon(wide, layout, design, assets, { contentOnly: true })).data;
  const differs = (i: number, j: number) => {
    const a1 = data[i + 3] / 255;
    const a2 = data[j + 3] / 255;
    return (
      Math.max(
        Math.abs(data[i] * a1 - data[j] * a2),
        Math.abs(data[i + 1] * a1 - data[j + 1] * a2),
        Math.abs(data[i + 2] * a1 - data[j + 2] * a2),
        Math.abs(data[i + 3] - data[j + 3]),
      ) > 56
    );
  };
  let area = 0;
  let edges = 0;
  for (let y = 0; y < wide - 1; y++) {
    for (let x = 0; x < wide - 1; x++) {
      const i = (y * wide + x) * 4;
      if (data[i + 3] < 13) continue;
      area++;
      if (differs(i, i + 4) || differs(i, i + wide * 4)) edges++;
    }
  }
  return area === 0 ? 0 : edges / area;
}
