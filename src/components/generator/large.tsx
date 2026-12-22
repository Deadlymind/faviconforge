"use client";
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { FirstIcon } from "@/components/home/first";
import { Drawn } from "@/components/places/drawn";
import { useSay, useTouch } from "@/lib/hooks";
import type { Sheet } from "@/lib/icon/sheet";
import { limits } from "@/lib/icon/work";
import { useDesk } from "./desk-context";

const [low, high] = limits.offsetX;
const [smallest, largest] = limits.scale;
const within = (value: number, least: number, most: number) => Math.min(most, Math.max(least, value));
/** Close to the middle the mark holds on to it. */
const drawnIn = (value: number): number => (Math.abs(value) < 1.6 ? 0 : Math.round(value * 2) / 2);

/** The icon as large as it fits. The mark can be dragged; with a dark version both are shown. */
export function Large() {
  const { work, history, drawing, night } = useDesk();
  const say = useSay();
  const touch = useTouch();
  const { offsetX, offsetY, scale } = work.design;
  const [held, setHeld] = useState(false);
  const drag = useRef<{ x: number; y: number; offsetX: number; offsetY: number; moved: boolean } | null>(null);

  const place = (next: { offsetX?: number; offsetY?: number; scale?: number }, first: boolean, label?: string) => (first ? history.set : history.amend)((now) => ({ ...now, design: { ...now.design, ...next } }), label);
  const down = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, offsetX, offsetY, moved: false };
    setHeld(true);
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    const from = drag.current;
    if (!from || !event.isPrimary) return;
    const { width } = event.currentTarget.getBoundingClientRect();
    const next = { offsetX: within(drawnIn(from.offsetX + ((event.clientX - from.x) / width) * 100), low, high), offsetY: within(drawnIn(from.offsetY + ((event.clientY - from.y) / width) * 100), low, high) };
    if (next.offsetX === offsetX && next.offsetY === offsetY) return;
    place(next, !from.moved);
    from.moved = true;
  };
  const up = () => {
    drag.current = null;
    setHeld(false);
  };
  const keys = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const step = event.shiftKey ? 5 : 0.5;
    const [x, y] = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key] ?? [0, 0];
    const grow = { "+": 2, "=": 2, "-": -2 }[event.key] ?? 0;
    if (!x && !y && !grow) return;
    event.preventDefault();
    if (grow) place({ scale: within(scale + grow, smallest, largest) }, true, "large-size");
    else place({ offsetX: within(offsetX + x, low, high), offsetY: within(offsetY + y, low, high) }, true, "large-place");
  };

  const picture = (sheet: Sheet | undefined, theme: "light" | "dark") => (
    <figure key={theme} data-theme={theme}>
      <div
        className="large-icon"
        role="application"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it takes keys
        tabIndex={0}
        aria-label={theme === "light" ? say("Your icon at large size") : say("Your icon in a dark theme")}
        aria-describedby="large-hint"
        data-held={held || undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={keys}
      >
        {sheet ? <Drawn sheet={sheet} purpose="app" size={1024} shown={512} /> : <FirstIcon size={512} />}
        {held ? (
          <>
            <i className="guide" data-axis="x" data-on={offsetX === 0 || undefined} />
            <i className="guide" data-axis="y" data-on={offsetY === 0 || undefined} />
          </>
        ) : null}
      </div>
      {night ? <figcaption>{theme === "light" ? "Light theme" : "Dark theme"}</figcaption> : null}
    </figure>
  );
  return (
    <div className="large" data-pair={night ? "" : undefined}>
      {picture(drawing?.sheet, "light")}
      {night ? picture(night, "dark") : null}
      <div className="large-foot">
        <p id="large-hint">{touch ? "Drag the mark to move it." : "Drag the mark, or move it with the arrow keys. Plus and minus change its size."}</p>
        <button type="button" className="btn small" disabled={offsetX === 0 && offsetY === 0} title={offsetX === 0 && offsetY === 0 ? "The mark is in the middle" : undefined} onClick={() => place({ offsetX: 0, offsetY: 0 }, true)}>
          Back to the middle
        </button>
      </div>
    </div>
  );
}
