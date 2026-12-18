import { contrastRatio, hexToRgb, mixRgb, type Rgb } from "./color";
import { getFontChoice, heaviestWeight } from "./fonts";
import { countGraphemes, resolveLayout } from "./layout";
import { canvasImageData, renderIcon, type RenderAssets } from "./render";
import type { IconDesign } from "./types";

export type SmallFix = "firstLetter" | "noPadding" | "noBorder" | "bolder";

export interface Issue {
  id: string;
  /** "warn" makes the icon hard to read at 16 px; "tip" is worth knowing but not blocking. */
  severity: "warn" | "tip";
  title: string;
  detail: string;
  /** Option of the small-size variant that addresses this issue. */
  fix?: SmallFix;
}

export interface Crispness {
  issues: Issue[];
  /** True when nothing makes the 16 px icon hard to read. */
  readable: boolean;
  /** Fixes worth switching on, in order. */
  suggested: SmallFix[];
  /** Size of the mark at 16 px, in whole pixels. */
  inkWidth: number;
  inkHeight: number;
}

const SMALL = 16;
const LIGHT_TAB: Rgb = [255, 255, 255];
const DARK_TAB: Rgb = [32, 33, 36];

/**
 * Inspect the 16 px rendition that would actually ship (the simplified one when
 * it is switched on) and report what makes it hard to read.
 */
export function analyzeCrispness(design: IconDesign, assets: RenderAssets): Crispness {
  const usingSmall = design.small.enabled;
  const layout = resolveLayout(design, usingSmall ? "small" : "standard");
  const issues: Issue[] = [];
  const applied = (fix: SmallFix) => usingSmall && design.small[fix];

  const content = canvasImageData(renderIcon(SMALL, layout, design, assets, { contentOnly: true })).data;
  let minX = SMALL;
  let minY = SMALL;
  let maxX = -1;
  let maxY = -1;
  let ink = 0;
  let solid = 0;
  let alphaSum = 0;
  const pixels: Rgb[] = [];
  for (let y = 0; y < SMALL; y++) {
    for (let x = 0; x < SMALL; x++) {
      const i = (y * SMALL + x) * 4;
      const a = content[i + 3];
      if (a <= 48) continue;
      ink++;
      if (a >= 200) solid++;
      alphaSum += a;
      if (a >= 128) pixels.push([content[i], content[i + 1], content[i + 2]]);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (ink === 0) {
    const what = design.source === "image" ? "Add an image" : design.source === "emoji" ? "Pick an emoji" : "Type a letter";
    return {
      issues: [{ id: "empty", severity: "warn", title: "Nothing to draw yet", detail: `${what} to see how it holds up at 16 px.` }],
      readable: false,
      suggested: [],
      inkWidth: 0,
      inkHeight: 0,
    };
  }

  const inkWidth = maxX - minX + 1;
  const inkHeight = maxY - minY + 1;
  const coversTile = ink / (SMALL * SMALL) > 0.85;

  // 1. Too many characters.
  if (design.source === "text") {
    const chars = countGraphemes(layout.text);
    if (chars >= 3) {
      issues.push({
        id: "chars",
        severity: "warn",
        title: `${chars} characters do not fit in 16 pixels`,
        detail: `Each letter gets about ${Math.max(1, Math.round(inkWidth / chars))} pixels of width, which is too few to tell them apart. One letter stays sharp.`,
        fix: applied("firstLetter") ? undefined : "firstLetter",
      });
    }
  }

  // 2. The mark is small inside the tile.
  if (!coversTile && Math.max(inkWidth, inkHeight) <= 9) {
    issues.push({
      id: "small",
      severity: "warn",
      title: `The mark is only ${inkWidth} × ${inkHeight} px of the 16 px tile`,
      detail: "Padding that looks balanced at 512 px leaves too few pixels for the mark itself in a browser tab.",
      fix: applied("noPadding") ? undefined : "noPadding",
    });
  }

  // 3. Strokes thinner than a pixel.
  if (design.source === "text" && solid / ink < 0.34) {
    const canGoBolder = heaviestWeight(design.fontId) > layout.weight;
    issues.push({
      id: "thin",
      severity: "warn",
      title: "Strokes are thinner than one pixel",
      detail: canGoBolder
        ? `Thin strokes are averaged into grey and look blurry. ${getFontChoice(design.fontId).label} has a heavier weight that holds up better.`
        : "Thin strokes are averaged into grey and look blurry. A larger mark or a sturdier font holds up better.",
      fix: canGoBolder ? (applied("bolder") ? undefined : "bolder") : applied("noPadding") ? undefined : "noPadding",
    });
  }

  // 4. Contrast between the mark and what is behind it. Text has one colour;
  // pictures and emoji have many, so they are judged by how much of the mark
  // stands out.
  if (!coversTile) {
    const textColor = design.source === "text" ? hexToRgb(design.textColor) : null;
    const standsOut = (behind: Rgb, minimum: number) => {
      if (textColor) return contrastRatio(textColor, behind) >= minimum;
      if (pixels.length === 0) return true;
      return pixels.filter((c) => contrastRatio(c, behind) >= minimum).length / pixels.length >= 0.3;
    };
    if (layout.bg.mode === "transparent") {
      const onLight = standsOut(LIGHT_TAB, 1.7);
      const onDark = standsOut(DARK_TAB, 1.7);
      if (!onLight || !onDark) {
        issues.push({
          id: "contrast",
          severity: "warn",
          title: `The mark fades into ${onLight ? "dark" : "light"} browser tabs`,
          detail: "With no background the icon sits directly on the tab colour, and browsers use both light and dark tabs. A background colour keeps it visible in both.",
        });
      }
    } else {
      const bg: Rgb =
        layout.bg.mode === "solid" ? hexToRgb(layout.bg.color) : mixRgb(hexToRgb(layout.bg.from), hexToRgb(layout.bg.to));
      if (!standsOut(bg, textColor ? 2.2 : 2)) {
        const ratio = textColor ? ` (${contrastRatio(textColor, bg).toFixed(1)}:1)` : "";
        issues.push({
          id: "contrast",
          severity: "warn",
          title: `Low contrast between mark and background${ratio}`,
          detail: "At this size only strong contrast survives. Aim for 3:1 or more by darkening one colour or lightening the other.",
        });
      }
    }
  }

  // 5. Detail that cannot survive 16 px (pictures only).
  if (design.source === "image" && assets.image) {
    const busy = edgeDensity(design, assets, usingSmall ? "small" : "standard");
    // Average opacity of the mark's pixels: line art thinner than a pixel fades to a haze.
    const opacity = alphaSum / ink / 255;
    if (busy > 0.36) {
      issues.push({
        id: "detail",
        severity: issues.some((i) => i.severity === "warn") ? "tip" : "warn",
        title: "Fine detail is lost at 16 px",
        detail: "Small text, textures and busy artwork blur together. A bold, simple mark with little padding reads best in a tab.",
        fix: applied("noPadding") ? undefined : "noPadding",
      });
    } else if (opacity < 0.5) {
      issues.push({
        id: "faint",
        severity: "warn",
        title: "The lines are too thin for 16 px",
        detail: "Lines thinner than a pixel fade into a faint haze. Use a version of the mark with thicker strokes or filled shapes, and less padding.",
        fix: applied("noPadding") ? undefined : "noPadding",
      });
    }
  }

  // 6. Hairline border.
  if (layout.border && layout.border.width * SMALL < 1) {
    issues.push({
      id: "border",
      severity: "tip",
      title: "The border is thinner than one pixel at 16 px",
      detail: "It shows up as a faint, uneven edge. Small icons are cleaner without it.",
      fix: applied("noBorder") ? undefined : "noBorder",
    });
  }

  const suggested: SmallFix[] = [];
  for (const issue of issues) {
    if (issue.fix && !suggested.includes(issue.fix)) suggested.push(issue.fix);
  }

  return {
    issues,
    readable: !issues.some((i) => i.severity === "warn"),
    suggested,
    inkWidth,
    inkHeight,
  };
}

/**
 * How busy the picture is: the share of its pixels (at 64 px) that sit on an
 * edge. A bold, simple mark is mostly flat colour; a photo, a screenshot or a
 * logo with a tagline is edges nearly everywhere, and none of them survive
 * being shrunk to 16 px.
 */
function edgeDensity(design: IconDesign, assets: RenderAssets, variant: "small" | "standard"): number {
  const layout = resolveLayout(design, variant);
  const size = 64;
  const data = canvasImageData(renderIcon(size, layout, design, assets, { contentOnly: true })).data;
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
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const i = (y * size + x) * 4;
      if (data[i + 3] < 13) continue;
      area++;
      if (differs(i, i + 4) || differs(i, i + size * 4)) edges++;
    }
  }
  return area === 0 ? 0 : edges / area;
}
