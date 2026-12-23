// favicon.svg. One file can hold several faces of the same icon: rules inside it swap the colours in a
// dark browser theme, and the version for 16 or 32 px where the icon is drawn that small.
import { readableOn } from "./color";
import { gradientLine, type Layout } from "./layout";
import { letterFrom, markPaths } from "./marks";
import { countTouched, cssColour, runsOf } from "./pixels";
import { markFont, placeMarkLetters, type RenderAssets } from "./render";
import { markShapeFor, type Sheet } from "./sheet";
import type { IconDesign } from "./types";
import { contentOf, type Placed } from "./vector";

const SIZE = 512;
/** Up to these widths the versions for 16 and 32 px are used. */
const upTo = { 16: 24, 32: 40 } as const;

const n = (value: number, digits = 2): string => String(Number(value.toFixed(digits)));
const esc = (value: string): string => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function shapeElement(layout: Layout, attrs = ""): string {
  if (layout.shape === "circle") return `<circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2}"${attrs}/>`;
  const r = layout.shape === "rounded" ? Math.min(SIZE / 2, layout.radius * SIZE) : 0;
  return `<rect width="${SIZE}" height="${SIZE}"${r > 0 ? ` rx="${n(r)}"` : ""}${attrs}/>`;
}

const fillOf = (design: IconDesign, id: string): string => (design.bgMode === "solid" ? design.bgColor : design.bgMode === "gradient" ? `url(#${id})` : "none");

function gradient(design: IconDesign, id: string): string {
  if (design.bgMode !== "gradient") return "";
  const line = gradientLine(design.gradientAngle, SIZE);
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n(line.x1)}" y1="${n(line.y1)}" x2="${n(line.x2)}" y2="${n(line.y2)}"><stop offset="0" stop-color="${esc(design.bgColor)}"/><stop offset="1" stop-color="${esc(design.bgColor2)}"/></linearGradient>`;
}

const tint = (id: string, colour: string): string => `<filter id="${id}" color-interpolation-filters="sRGB"><feFlood flood-color="${esc(colour)}"/><feComposite in2="SourceAlpha" operator="in"/></filter>`;

const place = ({ k, x, y }: Placed["at"], css = false): string => (css ? `translate(${n(x)}px,${n(y)}px) scale(${n(k, 5)})` : `translate(${n(x)} ${n(y)}) scale(${n(k, 5)})`);

type Painter = (paint: Readonly<Record<string, string>>) => string;
/** Colours as attributes. Next to a picture with rules of its own they go where such a rule cannot reach them. */
const painter = (ruled: boolean): Painter =>
  ruled
    ? (paint) => ` style="${Object.entries(paint).map(([name, value]) => `${name}:${esc(value)}`).join(";")}"`
    : (paint) =>
        Object.entries(paint)
          .map(([name, value]) => ` ${name}="${esc(value)}"`)
          .join("");

/** The whole icon as its pixels, for a version that was painted by hand. */
function pixelFace(sheet: Sheet, size: 16 | 32, name: string, inked: Painter): string {
  const paths = runsOf(sheet.data("tab", size), size).map(({ colour, d }) => `<path${inked({ fill: cssColour(colour) })} d="${d}"/>`);
  return `<g class="${name}" display="none" shape-rendering="crispEdges" transform="scale(${SIZE / size})">${paths.join("")}</g>`;
}

/** Why this design cannot be drawn as a vector, or null when it can. */
export function whyNoSvg(design: IconDesign, assets: RenderAssets): string | null {
  if (design.source === "image") {
    if (!assets.image) return "Add an image first.";
    return assets.image.isSvg ? null : "A photo or PNG has no vector outline. Upload an SVG, or use text, to get favicon.svg.";
  }
  if (design.source === "emoji") return assets.emoji ? null : "Pick an emoji first.";
  return design.text.trim() ? null : "Type a letter first.";
}

/** Build favicon.svg, or null when the source has no vector form. `dark` is the same icon in the colours for a dark theme. */
export function buildSvg(sheet: Sheet, dark: Sheet | null): string | null {
  const { look, assets, mark } = sheet;
  const { design, touches } = look;
  if (whyNoSvg(design, assets)) return null;
  const layout = sheet.layout("app", SIZE);
  const standard = contentOf(layout, design, assets, SIZE);
  if (!standard) return null;

  const ruled = assets.image?.svgText?.includes("<style") ?? false;
  const inked = painter(ruled);
  const defs: string[] = [];
  /** Rules by the condition they apply under, in the order they have to be written. */
  const rules = new Map<string, string[]>();
  const rule = (media: string, css: string) => rules.set(media, [...(rules.get(media) ?? []), css]);
  const inDark = "(prefers-color-scheme:dark)";

  // The outline and the background are the same in every version.
  const clipped = layout.shape !== "square" || layout.border !== null;
  if (clipped) defs.push(`<clipPath id="ff-clip">${shapeElement(layout)}</clipPath>`);
  defs.push(gradient(design, "ff-bg"));
  const night = dark?.look.design;
  const hasGround = design.bgMode !== "transparent" || (night && night.bgMode !== "transparent");
  const ground = hasGround ? `<rect class="ff-b" width="${SIZE}" height="${SIZE}" fill="${esc(fillOf(design, "ff-bg"))}"/>` : "";
  if (night) {
    defs.push(gradient(night, "ff-bg-dark"));
    if (hasGround) rule(inDark, `.ff-b{fill:${fillOf(night, "ff-bg-dark")}}`);
    if (design.source === "text") rule(inDark, `.ff-m{fill:${night.textColor}}`);
  }
  if (design.source === "image") {
    if (design.tint) defs.push(tint("ff-tint", design.textColor));
    if (night?.tint) {
      defs.push(tint("ff-tint-dark", night.textColor));
      rule(inDark, ".ff-m{filter:url(#ff-tint-dark)}");
    }
  }

  const paint = design.source === "text" ? ` fill="${esc(design.textColor)}"` : design.source === "image" && design.tint ? ' filter="url(#ff-tint)"' : "";
  const draw = ({ markup, at }: Placed, name: string): string => `<g class="ff-m ${name}"${paint}${name === "ff-0" ? "" : ' display="none"'} transform="${place(at)}">${markup}</g>`;
  const marks = [draw(standard, "ff-0")];
  const paintings: string[] = [];
  for (const size of [16, 32] as const) {
    const media = size === 16 ? `(max-width:${upTo[16]}px)` : `(min-width:${upTo[16] + 0.01}px) and (max-width:${upTo[32]}px)`;
    if (countTouched(touches[size])) {
      // Painted pixels are written down as colours, so a dark theme needs a face of its own.
      paintings.push(pixelFace(sheet, size, `ff-p${size}`, inked));
      rule(media, `.ff-v{display:none}.ff-p${size}{display:inline}`);
      if (dark) {
        paintings.push(pixelFace(dark, size, `ff-d${size}`, inked));
        rule(`${media} and (prefers-color-scheme:dark)`, `.ff-p${size}{display:none}.ff-d${size}{display:inline}`);
      }
      continue;
    }
    const small = sheet.layout("tab", size);
    const content = contentOf(small, design, assets, SIZE);
    if (!content) continue;
    if (content.key !== standard.key) {
      marks.push(draw(content, `ff-${size}`));
      rule(media, `.ff-0{display:none}.ff-${size}{display:inline}`);
    } else if (place(content.at) !== place(standard.at)) {
      rule(media, `.ff-0{transform:${place(content.at, true)}}`);
    }
    if (layout.border && !small.border) rule(media, ".ff-o{display:none}");
  }

  const border = layout.border ? shapeElement(layout, ` class="ff-o"${inked({ fill: "none", stroke: layout.border.color, "stroke-width": n(layout.border.width * SIZE * 2) })}`) : "";
  const inside = `${ground}${marks.join("")}${border}`;
  let body = clipped ? `<g clip-path="url(#ff-clip)">${inside}</g>` : inside;

  if (mark) {
    const shape = markShapeFor("tab", design.marks.shape);
    const font = assets.fonts.get(markFont);
    const letters = font ? placeMarkLetters(shape, mark.letter, font) : null;
    const cut = shape === "bar" || (shape === "corner" && layout.shape !== "circle");
    const drawn = `<g transform="scale(${SIZE / 16})"><path${inked({ fill: mark.color })} d="${markPaths[shape]}"/>${letters ? `<path class="ff-n"${inked({ fill: readableOn(mark.color) })} transform="translate(${n(letters.tx, 3)} ${n(letters.ty, 3)}) scale(${n(letters.k, 6)})" d="${letters.d}"/>` : ""}</g>`;
    if (letters) rule(`(max-width:${letterFrom - 1}px)`, ".ff-n{display:none}");
    body += cut && clipped ? `<g clip-path="url(#ff-clip)">${drawn}</g>` : drawn;
  }
  if (paintings.length) body = `<g class="ff-v">${body}</g>${paintings.join("")}`;

  // A picture that brings rules of its own must not recolour the background.
  if (ruled && hasGround) rule("", `.ff-b{fill:${fillOf(design, "ff-bg")}}`);
  const style = [...rules]
    .sort(([a], [b]) => Number(a !== "") - Number(b !== ""))
    .map(([media, css]) => (media ? `@media ${media}{${css.join("")}}` : css.join("")))
    .join("\n");
  const allDefs = defs.filter(Boolean).join("");
  return [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">`, style && `<style>${style}</style>`, allDefs && `<defs>${allDefs}</defs>`, body, "</svg>", ""].filter((part, index, all) => part || index === all.length - 1).join("\n");
}
