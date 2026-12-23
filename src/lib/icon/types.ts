import type { Touches } from "./pixels";

export type SourceKind = "image" | "text" | "emoji";
export type BackgroundMode = "solid" | "gradient" | "transparent";
export type ShapeKind = "square" | "rounded" | "circle";

/** Which rendition of the design is being drawn. */
export type Variant =
  /** The design exactly as configured. */
  | "standard"
  /** The simplified design used for the smallest sizes (when enabled). */
  | "small"
  /** apple-touch-icon: full-bleed square, always opaque. iOS rounds the corners itself. */
  | "apple"
  /** Maskable icon: full-bleed, opaque, content kept inside the 80% safe zone. */
  | "maskable";

export interface SmallVariant {
  enabled: boolean;
  /** Largest size (px) that uses the simplified design. */
  upTo: 16 | 32;
  /** Text only: keep just the first character. */
  firstLetter: boolean;
  /** Let the content fill the tile. */
  noPadding: boolean;
  /** Drop the border. */
  noBorder: boolean;
  /** Text only: use the heaviest weight of the font. */
  bolder: boolean;
}

/** Colours for favicon.svg in a browser with a dark theme. */
export interface DarkLook {
  enabled: boolean;
  bgMode: BackgroundMode;
  bgColor: string;
  bgColor2: string;
  textColor: string;
  /** Pictures only: paint the whole mark in `textColor`. */
  tint: boolean;
}

export type MarkShape = "corner" | "bar" | "dot";

/** A mark over the icon that tells a test site from the real one. */
export interface SiteMark {
  id: "staging" | "local";
  on: boolean;
  color: string;
  letter: string;
}

export interface SiteMarks {
  enabled: boolean;
  shape: MarkShape;
  sites: readonly SiteMark[];
}

export interface IconDesign {
  source: SourceKind;

  text: string;
  fontId: string;
  fontWeight: number;
  /** Colour of the text, and of a picture that is painted in one colour. */
  textColor: string;

  emoji: string;

  /** Pictures only: paint the whole mark in `textColor`. */
  tint: boolean;

  bgMode: BackgroundMode;
  bgColor: string;
  bgColor2: string;
  /** CSS-style gradient angle in degrees: 0 = to top, 90 = to right. */
  gradientAngle: number;

  shape: ShapeKind;
  /** Corner radius for the rounded shape, as a percentage of the icon size (0-50). */
  radius: number;

  /** Size of the content box as a percentage of the icon size (20-140). */
  scale: number;
  /** Offsets as a percentage of the icon size (-40 to 40). */
  offsetX: number;
  offsetY: number;

  /** Border width as a percentage of the icon size (0-12). 0 = no border. */
  borderWidth: number;
  borderColor: string;

  /** At 16 and 32 px: move and resize the mark by a fraction of a pixel until its edges fall on the pixel grid. */
  snap: boolean;
  small: SmallVariant;
  dark: DarkLook;
  marks: SiteMarks;
}

/** A picture somebody brought along: the file itself, so that it survives a reload. */
export interface Picture {
  name: string;
  blob: Blob;
}

/** Everything the drawing depends on. */
export interface IconLook {
  design: IconDesign;
  picture: Picture | null;
  /** Pixels painted by hand over the two smallest sizes. */
  touches: { readonly 16: Touches; readonly 32: Touches };
}

/** The whole work in progress: what undo goes back through and the draft keeps. */
export interface Work extends IconLook {
  app: WebAppSettings;
}

/** A picture, ready to be drawn. */
export interface ImageAsset {
  name: string;
  /** SVG pictures only: drawn anew at every size. */
  element: HTMLImageElement | null;
  width: number;
  height: number;
  isSvg: boolean;
  /** Sanitised SVG markup, present only for SVG uploads. */
  svgText?: string;
  /** True when an SVG points to pictures or fonts on other sites. No browser loads those in an icon. */
  outside?: boolean;
  /** True when an SVG holds text that is not turned into outlines. */
  liveText?: boolean;
  /** Pre-shrunk copies of a raster image, largest first, each half the size of the previous. */
  mips: HTMLCanvasElement[];
}

export interface WebAppSettings {
  /** Empty means "My Site", in the language of the visitor. */
  name: string;
  shortName: string;
  /** Colour of the browser toolbar. Empty means the background of the icon, whatever that is. */
  themeColor: string;
  backgroundColor: string;
  display: "standalone" | "minimal-ui" | "browser" | "fullscreen";
  /** Public path the icon files are served from, e.g. "/" or "/assets/icons/". */
  basePath: string;
  /** The page an installed site opens. */
  startUrl: string;
  includeSvg: boolean;
}

export const defaultDesign: IconDesign = {
  source: "text",
  text: "F",
  fontId: "inter",
  fontWeight: 900,
  textColor: "#ffffff",
  emoji: "🔥",
  tint: false,
  bgMode: "solid",
  bgColor: "#e8481c",
  bgColor2: "#ff9a3d",
  gradientAngle: 180,
  shape: "rounded",
  radius: 22,
  scale: 62,
  offsetX: 0,
  offsetY: 0,
  borderWidth: 0,
  borderColor: "#1a2130",
  snap: true,
  small: {
    enabled: false,
    upTo: 16,
    firstLetter: false,
    noPadding: false,
    noBorder: false,
    bolder: false,
  },
  dark: {
    enabled: false,
    bgMode: "solid",
    bgColor: "#2b323d",
    bgColor2: "#1d222b",
    textColor: "#ff7a45",
    tint: false,
  },
  marks: {
    enabled: false,
    shape: "corner",
    sites: [
      { id: "staging", on: true, color: "#ffc21f", letter: "S" },
      { id: "local", on: true, color: "#2f6bff", letter: "L" },
    ],
  },
};

export const defaultWebApp: WebAppSettings = {
  name: "",
  // Empty means "same as the site name": a typed site name then reaches short_name and the preview labels.
  shortName: "",
  themeColor: "",
  backgroundColor: "#ffffff",
  display: "standalone",
  basePath: "/",
  startUrl: "/",
  includeSvg: true,
};

/** The same icon in the colours for a dark theme. */
export function darkened(design: IconDesign): IconDesign {
  const { bgMode, bgColor, bgColor2, textColor, tint } = design.dark;
  return { ...design, bgMode, bgColor, bgColor2, textColor, tint: tint || design.tint };
}
