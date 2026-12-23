// One state of the work, drawn. Every size is drawn once, when somebody asks for it, and the
// preview, the browser tab, the checks and the files all take it from here: they cannot disagree.
import { resolveLayout, variantForSize, type Layout } from "./layout";
import { countTouched, type Dyes, overlay, packedHex } from "./pixels";
import { canvasImageData, context, createCanvas, drawMark, renderIcon, type RenderAssets } from "./render";
import { bestFit, clean, type Fit } from "./snap";
import type { IconLook, MarkShape, SiteMark, Variant } from "./types";

/** What an icon is drawn for. */
export type Purpose =
  /** Browser tabs, bookmarks, search results. */
  | "tab"
  /** The large icons of the web app manifest. */
  | "app"
  | "apple"
  | "maskable";

export interface Sheet {
  readonly look: IconLook;
  readonly assets: RenderAssets;
  readonly mark: SiteMark | null;
  /** Where everything goes at this size, lined up with the pixels where that is wanted. */
  layout(purpose: Purpose, size: number): Layout;
  /** How the mark was lined up, or null where it was not. */
  fit(size: number): Fit | null;
  canvas(purpose: Purpose, size: number): HTMLCanvasElement;
  /** Only the mark of a small icon, without background and border. */
  ink(size: 16 | 32): Uint8ClampedArray<ArrayBuffer>;
  /** The drawn icon without the pixels painted by hand. */
  plain(size: 16 | 32): Uint8ClampedArray<ArrayBuffer>;
  /** The colours that painted pixels share with the design. */
  dyes(size: 16 | 32): Dyes;
  data(purpose: Purpose, size: number): Uint8ClampedArray<ArrayBuffer>;
}

const isSmall = (size: number): size is 16 | 32 => size === 16 || size === 32;

/** The shape a mark takes. Launchers cut the corners off a maskable icon, so there it is a bar. */
export const markShapeFor = (purpose: Purpose, shape: MarkShape): MarkShape => (purpose === "maskable" ? "bar" : shape);

export function makeSheet(look: IconLook, assets: RenderAssets, mark: SiteMark | null = null): Sheet {
  const { design, touches } = look;
  const once = <T>(make: (purpose: Purpose, size: number) => T) => {
    const made = new Map<string, T>();
    return (purpose: Purpose, size: number): T => {
      const key = `${purpose} ${size}`;
      let value = made.get(key);
      if (value === undefined) {
        value = make(purpose, size);
        made.set(key, value);
      }
      return value;
    };
  };
  const variantOf = (purpose: Purpose, size: number): Variant => (purpose === "tab" ? variantForSize(design, size) : purpose === "app" ? "standard" : purpose);

  const fitted = once((purpose, size): { layout: Layout; fit: Fit | null } => {
    const layout = resolveLayout(design, variantOf(purpose, size));
    if (purpose !== "tab" || !isSmall(size) || !design.snap) return { layout, fit: null };
    const moved = (scale: number, dx: number, dy: number): Layout => ({ ...layout, box: layout.box * scale, cx: layout.cx + dx / size, cy: layout.cy + dy / size });
    const fit = bestFit((scale, over, dx, dy) => {
      const data = canvasImageData(renderIcon(size * over, moved(scale, dx, dy), design, assets, { contentOnly: true })).data;
      const ink = new Uint8Array(data.length / 4);
      for (let at = 0; at < ink.length; at++) ink[at] = data[at * 4 + 3];
      return ink;
    }, size);
    return { layout: moved(fit.scale, fit.dx, fit.dy), fit };
  });

  const content = once((purpose, size): HTMLCanvasElement => {
    const { layout, fit } = fitted(purpose, size);
    const drawn = renderIcon(size, layout, design, assets, { contentOnly: true });
    if (!fit) return drawn;
    const pixels = canvasImageData(drawn);
    // Letters have their own thin edges. What lies beside a picture that was made smaller is only a haze.
    clean(pixels.data, design.source === "image" ? 32 : 20);
    context(drawn, true).putImageData(pixels, 0, 0);
    return drawn;
  });
  const bare = once((purpose, size): HTMLCanvasElement => {
    const { layout, fit } = fitted(purpose, size);
    return renderIcon(size, layout, design, assets, fit ? { content: content(purpose, size) } : {});
  });

  const dyes = once((purpose, size): Dyes => ({
    ground: canvasImageData(renderIcon(size, fitted(purpose, size).layout, design, assets, { content: createCanvas(size) })).data,
    ink: packedHex(design.textColor),
    inked: design.source === "text" || (design.source === "image" && design.tint),
    field: (design.bgMode === "transparent" ? [] : design.bgMode === "solid" ? [design.bgColor] : [design.bgColor, design.bgColor2]).map(packedHex),
  }));

  const canvas = once((purpose, size): HTMLCanvasElement => {
    const painted = purpose === "tab" && isSmall(size) && countTouched(touches[size]) > 0;
    if (!painted && !mark) return bare(purpose, size);
    const copy = createCanvas(size);
    const ctx = context(copy, true);
    if (painted) ctx.putImageData(new ImageData(overlay(canvasImageData(bare(purpose, size)).data as Uint8ClampedArray<ArrayBuffer>, touches[size as 16 | 32], dyes(purpose, size)), size, size), 0, 0);
    else ctx.drawImage(bare(purpose, size), 0, 0);
    if (mark) drawMark(copy, fitted(purpose, size).layout, markShapeFor(purpose, design.marks.shape), mark, assets);
    return copy;
  });
  const data = once((purpose, size) => canvasImageData(canvas(purpose, size)).data as Uint8ClampedArray<ArrayBuffer>);

  return {
    look,
    assets,
    mark,
    layout: (purpose, size) => fitted(purpose, size).layout,
    fit: (size) => fitted("tab", size).fit,
    canvas,
    ink: (size) => canvasImageData(content("tab", size)).data as Uint8ClampedArray<ArrayBuffer>,
    plain: (size) => canvasImageData(bare("tab", size)).data as Uint8ClampedArray<ArrayBuffer>,
    dyes: (size) => dyes("tab", size),
    data,
  };
}
