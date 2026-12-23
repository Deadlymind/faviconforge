"use client";
import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { calm, useSay } from "@/lib/hooks";
import { cssColour, line, pixelAt } from "@/lib/icon/pixels";

export type Stroke = {
  /** Cells the pointer went over since the last call. */
  cells: number[];
  /** The first call of a stroke. */
  start: boolean;
  /** The cell the stroke began in. */
  first: number;
};

type Props = {
  size: 16 | 32;
  /** RGBA, row by row. Null until the first drawing is finished: then `first` is shown. */
  data: Uint8ClampedArray | null;
  /** The colours the page is delivered with. */
  first?: readonly string[];
  onStroke: (stroke: Stroke) => void;
  label: string;
  hint: string;
  /** The page scrolls when a finger moves up or down over the board. */
  scrolls?: boolean;
  /** The lines through the middle that mirrors stand on. */
  axisX?: boolean;
  axisY?: boolean;
  className?: string;
};

const colourAt = (data: ArrayLike<number>, cell: number): string => {
  const colour = pixelAt(data, cell);
  return colour & 255 ? cssColour(colour) : "transparent";
};

/** The icon as large squares. They are flipped by click, drag, finger or keyboard. */
export function Board({ size, data, first, onStroke, label, hint, scrolls = false, axisX = false, axisY = false, className = "" }: Props) {
  const say = useSay();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const stroke = useRef<{ first: number; last: number; waiting: boolean; x: number; y: number } | null>(null);
  /** A stroke made with the keys goes on until Shift is let go, or the cursor moves without it. */
  const pressed = useRef(false);
  const [cursor, setCursor] = useState(size * (size / 2) + size / 2);
  const [byKeys, setByKeys] = useState(false);
  const colours = useMemo(() => (data ? Array.from({ length: size * size }, (_, cell) => colourAt(data, cell)) : (first ?? new Array<string>(size * size).fill("transparent"))), [data, first, size]);

  // Pixels that change turn over, one diagonal after the other. A single one turns at once.
  const before = useRef(colours);
  useLayoutEffect(() => {
    const old = before.current;
    before.current = colours;
    if (old === colours || old.length !== colours.length || calm()) return;
    const changed = colours.flatMap((colour, cell) => (colour === old[cell] ? [] : [cell]));
    const wave = changed.length > size / 2;
    for (const cell of changed) {
      box.current?.children[cell]?.animate(
        [
          { backgroundColor: old[cell], transform: "none" },
          { backgroundColor: old[cell], transform: "scaleX(0)", offset: 0.5 },
          { backgroundColor: colours[cell], transform: "scaleX(0)", offset: 0.5 },
          { backgroundColor: colours[cell], transform: "none" },
        ],
        { duration: 200, delay: wave ? ((cell % size) + Math.floor(cell / size)) * (128 / size) : 0, fill: "backwards", easing: "ease-in-out" },
      );
    }
  }, [colours, size]);

  const cellAt = ({ clientX, clientY }: { clientX: number; clientY: number }): number | null => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = Math.floor(((clientX - rect.left) / rect.width) * size);
    const y = Math.floor(((clientY - rect.top) / rect.height) * size);
    return x < 0 || y < 0 || x >= size || y >= size ? null : y * size + x;
  };

  const down = (event: PointerEvent) => {
    // With a second finger somebody wants to zoom: the first one does not paint any more.
    if (!event.isPrimary && stroke.current?.waiting) stroke.current = null;
    if (event.button !== 0 || !event.isPrimary) return;
    const cell = cellAt(event);
    if (cell === null) return;
    // A finger may be about to scroll or to zoom: it paints when it is lifted, or once it moves on.
    const waiting = event.pointerType === "touch";
    if (!waiting) event.currentTarget.setPointerCapture(event.pointerId);
    pressed.current = false;
    stroke.current = { first: cell, last: cell, waiting, x: event.clientX, y: event.clientY };
    setCursor(cell);
    setByKeys(false);
    if (!waiting) onStroke({ cells: [cell], start: true, first: cell });
  };
  const move = (event: PointerEvent) => {
    const now = stroke.current;
    if (!now || !event.isPrimary) return;
    const cell = cellAt(event);
    if (now.waiting) {
      // Up and down is for the page, where the page scrolls.
      if (Math.hypot(event.clientX - now.x, scrolls ? 0 : event.clientY - now.y) < 8) return;
      now.waiting = false;
      onStroke({ cells: [now.first], start: true, first: now.first });
    }
    if (cell === null || cell === now.last) return;
    onStroke({ cells: line(now.last, cell, size), start: false, first: now.first });
    now.last = cell;
  };
  const up = () => {
    const now = stroke.current;
    stroke.current = null;
    if (!now) return;
    if (now.waiting) onStroke({ cells: [now.first], start: true, first: now.first });
  };
  const cancel = () => {
    stroke.current = null;
  };
  const release = () => {
    pressed.current = false;
  };

  const keys = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const x = cursor % size;
    const y = Math.floor(cursor / size);
    const to: Record<string, [number, number]> = { ArrowLeft: [x - 1, y], ArrowRight: [x + 1, y], ArrowUp: [x, y - 1], ArrowDown: [x, y + 1], Home: [0, y], End: [size - 1, y], PageUp: [x, 0], PageDown: [x, size - 1] };
    const next = to[event.key];
    if (next) {
      event.preventDefault();
      const cell = Math.min(size - 1, Math.max(0, next[1])) * size + Math.min(size - 1, Math.max(0, next[0]));
      setCursor(cell);
      setByKeys(true);
      if (!event.shiftKey) release();
      else if (cell !== cursor) {
        onStroke(pressed.current ? { cells: [cell], start: false, first: cursor } : { cells: [cell], start: true, first: cell });
        pressed.current = true;
      }
    } else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      setByKeys(true);
      onStroke({ cells: [cursor], start: true, first: cursor });
      pressed.current = true;
    }
  };

  // A finger that draws must not move the page behind it.
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const hold = (event: TouchEvent) => {
      if (stroke.current && !stroke.current.waiting && event.cancelable) event.preventDefault();
    };
    element.addEventListener("touchmove", hold, { passive: false });
    return () => element.removeEventListener("touchmove", hold);
  }, []);

  const mark: CSSProperties = { gridColumn: (cursor % size) + 1, gridRow: Math.floor(cursor / size) + 1 };
  return (
    <div className={`board ${className}`} data-size={size}>
      <div
        ref={box}
        className="board-cells"
        role="application"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it takes keys
        tabIndex={0}
        aria-label={label}
        aria-describedby={id}
        style={{ "--size": size, touchAction: scrolls ? "pan-y pinch-zoom" : "pinch-zoom" } as CSSProperties}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        onKeyDown={keys}
        onKeyUp={(event) => event.key === "Shift" && release()}
        onBlur={release}
      >
        {colours.map((background, cell) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a pixel is its place
          <i key={cell} style={{ background }} />
        ))}
        <b className="board-cursor" style={mark} />
        {axisX ? <b className="board-axis" data-axis="x" /> : null}
        {axisY ? <b className="board-axis" data-axis="y" /> : null}
      </div>
      <span id={id} className="unseen">
        {hint}
      </span>
      <span className="unseen" role="status" translate="no">
        {byKeys ? say("Row {row}, column {column}, {colour}", { row: Math.floor(cursor / size) + 1, column: (cursor % size) + 1, colour: colours[cursor] === "transparent" ? say("see-through") : colours[cursor] }) : ""}
      </span>
    </div>
  );
}
