"use client";
import { useMemo } from "react";
import { firstCheck } from "@/components/home/first";
import { analyzeCrispness, type Crispness } from "@/lib/icon/analyze";
import { type Check, checkPackage } from "@/lib/icon/checks";
import type { Sheet } from "@/lib/icon/sheet";
import type { Work } from "@/lib/icon/types";
import type { Built } from "@/lib/use-package";
import type { Drawing } from "@/lib/use-sheet";

export interface Findings {
  /** The 16 px check, with what is hard to see in the dark version. */
  small: Crispness;
  /** What was found in the finished files. Null until there are some. */
  files: Check[] | null;
}

/** Everything the workspace has to say about the icon, found once for all places that say it. */
export function useFindings(work: Work, drawing: Drawing | null, night: Sheet | null, { pkg }: Built): Findings {
  const small = useMemo((): Crispness => {
    if (!drawing) return firstCheck;
    // With a dark version each of the two is only seen in tabs of its own kind.
    const day = analyzeCrispness(drawing.sheet, night ? "light" : "both");
    const pale = night ? analyzeCrispness(night, "dark").issues.find(({ id }) => id === "contrast") : undefined;
    return pale && day.width ? { ...day, readable: false, issues: [...day.issues, { ...pale, id: "night", title: "The dark version is hard to see" }] } : day;
  }, [drawing, night]);
  const files = useMemo(() => (pkg && drawing ? checkPackage(pkg, work, drawing.sheet, drawing.assets.fontFailed) : null), [pkg, work, drawing]);
  return useMemo(() => ({ small, files }), [small, files]);
}
