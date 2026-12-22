import { createContext, use } from "react";
import type { History } from "@/kit";
import type { Sheet } from "@/lib/icon/sheet";
import type { IconDesign, WebAppSettings, Work } from "@/lib/icon/types";
import type { Built } from "@/lib/use-package";
import type { Drawing } from "@/lib/use-sheet";
import type { Findings } from "./findings";

/** What the stage shows. */
export type View = "16" | "32" | "large" | "browser" | "phones";
/** What a phone shows: there is room for one part of the workspace at a time. */
export type Pane = "paint" | "design" | "check" | "files";

export type Tool = "pencil" | "eraser" | "bucket" | "dropper" | "restore";
/** What painting is done with. It is the same for both sizes, and still there after a look at another view. */
export interface Brush {
  tool: Tool;
  /** Null stands for the colour of the letters. */
  ink: number | null;
  mirror: { x: boolean; y: boolean };
}

export interface Desk {
  work: Work;
  history: History<Work>;
  drawing: Drawing | null;
  /** The icon in the colours for a dark theme, when somebody will ever see them. */
  night: Sheet | null;
  /** Whether the package gets a favicon.svg. The reason says why this icon cannot have one. */
  support: { available: boolean; reason: string | null };
  built: Built;
  findings: Findings;
  view: View;
  show: (view: View) => void;
  brush: Brush;
  setBrush: (next: Partial<Brush>) => void;
  /** Changes the design. Changes with the same label in quick succession are one step for Undo. */
  change: (next: Partial<IconDesign> | ((design: IconDesign) => Partial<IconDesign>), label?: string) => void;
  changeApp: (next: Partial<WebAppSettings>, label?: string) => void;
  /** Asks for a file. */
  pick: () => void;
  takeSample: () => void;
  dropPicture: () => void;
}

export const DeskContext = createContext<Desk | null>(null);

export function useDesk(): Desk {
  const desk = use(DeskContext);
  if (!desk) throw new Error("This part belongs inside the workspace");
  return desk;
}
