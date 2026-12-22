"use client";
import { useLayoutEffect, useRef } from "react";
import type { Purpose, Sheet } from "@/lib/icon/sheet";

type Props = {
  sheet: Sheet;
  purpose: Purpose;
  /** Pixels in the picture. */
  size: number;
  /** CSS pixels on the page. */
  shown?: number;
  className?: string;
  /** What it is, for people who cannot see it. Without it the picture is decoration. */
  label?: string;
};

/** One size of the icon, as it is in the files. */
export function Drawn({ sheet, purpose, size, shown = size, className, label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(sheet.canvas(purpose, size), 0, 0);
  }, [sheet, purpose, size]);
  return <canvas ref={canvas} className={className} width={size} height={size} style={{ width: shown, height: shown }} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} />;
}
