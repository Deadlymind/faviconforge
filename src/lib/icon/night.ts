// Colours for a dark theme, made from the ones the icon has.
import { contrastRatio, hexToRgb, mixRgb, partnerOf, rgbToHex, type Rgb } from "./color";
import { presets, wears } from "./presets";
import type { DarkLook, IconDesign } from "./types";

const night: Rgb = [18, 22, 29];
const white: Rgb = [255, 255, 255];

/** A deep ground and a light mark in the same hue. The mark is as strong as it has to be, and no paler. */
export function nightOf(design: IconDesign): Pick<DarkLook, "bgMode" | "bgColor" | "bgColor2" | "textColor"> {
  const known = presets.find((preset) => wears(design, preset));
  if (known) return known.dark;
  const bare = design.bgMode === "transparent";
  const hue = hexToRgb(bare ? design.textColor : design.bgColor);
  const ground = mixRgb(hue, night, 0.8);
  let mark = hue;
  for (let step = 1; step <= 20 && contrastRatio(mark, bare ? [32, 33, 36] : ground) < 6; step++) mark = mixRgb(hue, white, step / 20);
  const colour = rgbToHex(ground);
  return { bgMode: bare ? "transparent" : "solid", bgColor: colour, bgColor2: partnerOf(colour), textColor: rgbToHex(mark) };
}

/** Whether these are still the colours nobody has chosen, so that others may take their place. */
export const nightIsGiven = ({ dark }: IconDesign): boolean => presets.some((preset) => preset.dark.bgColor === dark.bgColor && preset.dark.textColor === dark.textColor);
