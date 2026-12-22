// Colours that work: every pair keeps its contrast at 16 px, in light and in dark tabs.
import { partnerOf } from "./color";
import type { DarkLook, IconDesign } from "./types";

export interface Preset {
  name: string;
  light: Pick<IconDesign, "bgMode" | "bgColor" | "bgColor2" | "gradientAngle" | "textColor">;
  dark: Pick<DarkLook, "bgMode" | "bgColor" | "bgColor2" | "textColor">;
}

/** One colour each. The second one is there for whoever wants a gradient next. */
const flat = (name: string, bgColor: string, textColor: string, darkBg: string, darkText: string): Preset => ({
  name,
  light: { bgMode: "solid", bgColor, bgColor2: partnerOf(bgColor), gradientAngle: 180, textColor },
  dark: { bgMode: "solid", bgColor: darkBg, bgColor2: partnerOf(darkBg), textColor: darkText },
});

export const presets: readonly Preset[] = [
  {
    name: "Ember",
    light: { bgMode: "solid", bgColor: "#e8481c", bgColor2: "#ff9a3d", gradientAngle: 180, textColor: "#ffffff" },
    dark: { bgMode: "solid", bgColor: "#2b323d", bgColor2: "#1d222b", textColor: "#ff7a45" },
  },
  flat("Ink", "#1a2130", "#ffd23f", "#ffd23f", "#1a2130"),
  flat("Lagoon", "#0a6c80", "#c8fff2", "#12343c", "#5fe3cf"),
  flat("Moss", "#2c7a3a", "#f1ffd0", "#1d3a24", "#a8e06a"),
  {
    name: "Orchid",
    light: { bgMode: "gradient", bgColor: "#d3247c", bgColor2: "#6a3df0", gradientAngle: 180, textColor: "#ffffff" },
    dark: { bgMode: "solid", bgColor: "#2d1f4d", bgColor2: "#2d1f4d", textColor: "#ff8fc4" },
  },
  flat("Paper", "#ffffff", "#1a2130", "#eef2f7", "#1a2130"),
  {
    name: "No background",
    light: { bgMode: "transparent", bgColor: "#e8481c", bgColor2: "#e8481c", gradientAngle: 180, textColor: "#e8481c" },
    dark: { bgMode: "transparent", bgColor: "#2b323d", bgColor2: "#2b323d", textColor: "#ff7a45" },
  },
];

export const withPreset = (design: IconDesign, { light, dark }: Preset): IconDesign => ({ ...design, ...light, dark: { ...design.dark, ...dark } });

export const wears = (design: IconDesign, { light }: Preset): boolean =>
  design.bgMode === light.bgMode && design.textColor === light.textColor && (light.bgMode === "transparent" || (design.bgColor === light.bgColor && (light.bgMode === "solid" || design.bgColor2 === light.bgColor2)));
