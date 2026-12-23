"use client";
import { useMemo, useRef, useState } from "react";
import { Board, type Stroke } from "@/components/board/board";
import { firstCells } from "@/components/home/first";
import { PixelIcon } from "@/components/site/pixel-icon";
import { plural, t } from "@/i18n";
import { toast, useCommands } from "@/kit";
import type { Art } from "@/lib/art";
import { useSay, useTouch } from "@/lib/hooks";
import { area, coloursOf, countTouched, cssColour, mirrored, packedHex, paint, pixelAt, type Touch, touchOf, untouched } from "@/lib/icon/pixels";
import { markFromPixels } from "@/lib/icon/take-over";
import { type Tool, useDesk } from "./desk-context";

const tools: readonly { id: Tool; title: string; does: string; keys: string }[] = [
  { id: "pencil", title: "Pencil", does: "Click or drag to paint pixels.", keys: "p" },
  { id: "eraser", title: "Eraser", does: "Makes pixels see-through.", keys: "e" },
  { id: "bucket", title: "Fill", does: "Fills connected pixels of one colour.", keys: "f" },
  { id: "dropper", title: "Pick a colour", does: "Takes the colour of a pixel, then paints with it.", keys: "i" },
  { id: "restore", title: "Restore", does: "Gives painted pixels back to the design.", keys: "r" },
];

/** The pixels of one small size, to be painted by hand. */
export function Paint({ size }: { size: 16 | 32 }) {
  const { work, history, drawing, brush, setBrush } = useDesk();
  const { set, amend } = history;
  const { tool, mirror } = brush;
  const say = useSay();
  const touch = useTouch();
  const begun = useRef(false);
  /** What the stroke began with. The dropper hands over to the pencil while the button is still down. */
  const held = useRef<Tool>("pencil");
  /** The picture that was made of these pixels last. */
  const [made, setMade] = useState("");

  const data = drawing?.sheet.data("tab", size) ?? null;
  const dyes = drawing?.sheet.dyes(size);
  const touches = work.touches[size];
  const painted = countTouched(touches);
  const ink = brush.ink ?? packedHex(work.design.textColor);
  const colours = useMemo(() => {
    const own = [packedHex(work.design.textColor), ...(work.design.bgMode === "transparent" ? [] : [packedHex(work.design.bgColor)])];
    return [...new Set([...own, ...(data ? coloursOf(data, 8) : []), packedHex("#ffffff"), packedHex("#1a2130")])].slice(0, 8);
  }, [data, work.design]);

  const take = (next: Tool) => setBrush({ tool: next });
  /** A new colour is there to be painted with. */
  const dip = (colour: number) => setBrush({ ink: colour, tool: tool === "bucket" ? "bucket" : "pencil" });
  const flipMirror = (axis: "x" | "y") => setBrush({ mirror: { ...mirror, [axis]: !mirror[axis] } });

  const put = (cells: readonly number[], value: Touch | ((cell: number) => Touch)) => {
    if (paint(touches, size, cells, value) === touches) return;
    // The whole stroke is one step for Undo.
    const step = begun.current ? amend : set;
    begun.current = true;
    step((now) => ({ ...now, touches: { ...now.touches, [size]: paint(now.touches[size], size, cells, value) } }));
  };
  const stroke = ({ cells, start, first }: Stroke) => {
    if (!data || !dyes) return;
    if (start) {
      begun.current = false;
      held.current = tool;
    }
    const dye = (colour: number) => (cell: number) => touchOf(colour, cell, dyes);
    if (held.current === "dropper") {
      if (!start) return;
      const colour = pixelAt(data, first);
      // There is no colour to take from a see-through pixel. What makes such pixels is the eraser.
      if (colour & 255) dip(colour);
      else take("eraser");
      return;
    }
    if (held.current === "bucket") {
      if (start) put(mirrored(area(data, size, first), size, mirror), dye(ink));
      return;
    }
    put(mirrored(cells, size, mirror), held.current === "restore" ? null : dye(held.current === "eraser" ? 0 : ink));
  };

  const clear = () => set((now) => ({ ...now, touches: { ...now.touches, [size]: untouched } }));
  const everywhere = () => {
    if (!drawing || !data) return;
    const mark = markFromPixels(data, size, drawing.sheet);
    if (!mark) {
      toast.error(t("There is no mark in these pixels"), { description: t("Everything has the colour of the background.") });
      return;
    }
    // The second click of a double click, or nothing has been painted since the last one.
    if (work.design.source === "image" && made === mark.svg) return;
    setMade(mark.svg);
    const picture = { name: `pixels-${size}.svg`, blob: new Blob([mark.svg], { type: "image/svg+xml" }) };
    set((now) => ({ ...now, picture, design: { ...now.design, ...mark.place, source: "image", tint: false } }));
    toast.success(t("Every size is made of these pixels now"), { action: { label: t("Undo"), onClick: history.undo } });
  };

  const group = say("Pixels");
  useCommands([
    ...tools.map(({ id, title, keys }) => ({ id: `tool-${id}`, title: say(title), group, keys, run: () => take(id) })),
    { id: "mirror-x", title: say("Mirror left and right"), group, keys: "m", run: () => flipMirror("x") },
    { id: "mirror-y", title: say("Mirror top and bottom"), group, keys: "shift+m", run: () => flipMirror("y") },
    { id: "clear-pixels", title: say("Remove the painted pixels"), group, run: clear, when: painted > 0 },
    { id: "pixels-everywhere", title: say("Use these pixels for every size"), group, run: everywhere, when: data !== null },
  ]);

  const active = tools.find(({ id }) => id === tool);
  const flip = (axis: "x" | "y", title: string, icon: Art) => (
    <button type="button" className="tool" aria-pressed={mirror[axis]} aria-label={title} title={title} onClick={() => flipMirror(axis)}>
      <PixelIcon name={icon} size={24} />
    </button>
  );
  return (
    <div className="paint" data-size={size}>
      <div className="paint-tools" role="group" aria-label="Pixel tools">
        {tools.map(({ id, title, keys }) => (
          <button key={id} type="button" className="tool" aria-pressed={tool === id} aria-label={title} title={`${say(title)} (${keys.toUpperCase()})`} onClick={() => take(id)}>
            <PixelIcon name={id} size={24} />
          </button>
        ))}
        <span className="paint-gap" />
        {flip("x", "Mirror left and right", "mirrorX")}
        {flip("y", "Mirror top and bottom", "mirrorY")}
      </div>
      <div className="paint-area">
        <Board
          size={size}
          data={data}
          first={size === 16 ? firstCells : undefined}
          onStroke={stroke}
          label={size === 16 ? "The 16 pixel icon, magnified" : "The 32 pixel icon, magnified"}
          hint="Arrow keys move the cursor, the space bar uses the tool. With Shift the arrow keys paint."
          axisX={mirror.x}
          axisY={mirror.y}
        />
      </div>
      <div className="paint-inks" role="group" aria-label="Colours to paint with">
        <label className="ink-well" title={say("Another colour")}>
          <input type="color" value={cssColour(ink).slice(0, 7)} aria-label="Another colour" onChange={(event) => dip(packedHex(event.currentTarget.value))} />
        </label>
        {colours.map((colour) => (
          <button key={colour} type="button" className="ink" style={{ background: cssColour(colour) }} aria-pressed={colour === ink} aria-label={say("Paint with {colour}", { colour: cssColour(colour) })} title={cssColour(colour)} onClick={() => dip(colour)} />
        ))}
      </div>
      <div className="paint-foot">
        <p>
          {painted ? <span translate="no">{plural(painted, "{count} pixel painted by you", "{count} pixels painted by you")}</span> : tool === "pencil" && touch ? (size === 32 ? "Tap or drag to paint pixels. Two fingers zoom in." : "Tap or drag to paint pixels.") : active?.does}
        </p>
        {painted ? (
          <button type="button" className="btn small" onClick={clear}>
            Remove them
          </button>
        ) : null}
        <button type="button" className="btn small" disabled={!data} onClick={everywhere}>
          Use these pixels for every size
        </button>
      </div>
    </div>
  );
}
