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

export interface IconDesign {
  source: SourceKind;

  text: string;
  fontId: string;
  fontWeight: number;
  /** Colour of the text (text source only). */
  textColor: string;

  emoji: string;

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

  small: SmallVariant;
}

/** An uploaded image, kept in memory only. */
export interface ImageAsset {
  name: string;
  /** Object or data URL the element was loaded from. */
  url: string;
  element: HTMLImageElement;
  width: number;
  height: number;
  isSvg: boolean;
  /** Sanitised SVG markup, present only for SVG uploads. */
  svgText?: string;
  /** Pre-shrunk copies of a raster image, largest first, each half the size of the previous. */
  mips: HTMLCanvasElement[];
}

export interface WebAppSettings {
  name: string;
  shortName: string;
  themeColor: string;
  backgroundColor: string;
  display: "standalone" | "minimal-ui" | "browser" | "fullscreen";
  /** Public path the icon files are served from, e.g. "/" or "/assets/icons/". */
  basePath: string;
  includeSvg: boolean;
}

export const defaultDesign: IconDesign = {
  source: "text",
  text: "F",
  fontId: "inter",
  fontWeight: 900,
  textColor: "#ffffff",
  emoji: "🔥",
  bgMode: "gradient",
  bgColor: "#ff8a1f",
  bgColor2: "#e5380b",
  gradientAngle: 160,
  shape: "rounded",
  radius: 22,
  scale: 58,
  offsetX: 0,
  offsetY: 0,
  borderWidth: 0,
  borderColor: "#1b2233",
  small: {
    enabled: false,
    upTo: 16,
    firstLetter: false,
    noPadding: false,
    noBorder: false,
    bolder: false,
  },
};

export const defaultWebApp: WebAppSettings = {
  name: "My Site",
  // Empty means "same as the site name": a typed site name then reaches short_name and the preview labels.
  shortName: "",
  themeColor: "#e5380b",
  backgroundColor: "#ffffff",
  display: "standalone",
  basePath: "/",
  includeSvg: true,
};
