"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Stroke } from "@/components/board/board";
import { t } from "@/i18n";
import { toast, useCommands, useHistory, useIntake } from "@/kit";
import { sendFiles, sendWork } from "@/lib/handover";
import { useSay } from "@/lib/hooks";
import { kindOf, pictureTypes } from "@/lib/icon/assets";
import { bringPicture } from "@/lib/icon/bring";
import { packedHex, paint, pixelAt, unpacked, untouched } from "@/lib/icon/pixels";
import { type Preset, withPreset } from "@/lib/icon/presets";
import { siteName } from "@/lib/icon/snippets";
import type { IconDesign, Work } from "@/lib/icon/types";
import { emptyWork } from "@/lib/icon/work";
import { tabPicture, wear } from "@/lib/live";
import { useDrawing } from "@/lib/use-sheet";
import { useLocale } from "@/use-locale";
import { Hero } from "./hero";
import { OldFile } from "./old-file";
import { Places } from "./places";
import { Tree } from "./tree";

/** The two colours a pixel flips between: the mark, and what is behind it. */
function pair({ bgMode, bgColor, textColor }: IconDesign): { ink: number; ground: number } {
  return { ink: packedHex(textColor), ground: bgMode === "transparent" ? 0 : packedHex(bgColor) };
}

/** Whether this pixel looks like the mark rather than the background. */
function isInk(pixel: number, { ink, ground }: { ink: number; ground: number }): boolean {
  const [r, g, b, a] = unpacked(pixel);
  if (a < 128) return false;
  if (!ground) return true;
  const far = (to: number): number => {
    const [r2, g2, b2] = unpacked(to);
    return Math.hypot(r - r2, g - g2, b - b2);
  };
  return far(ink) < far(ground);
}

/** The icon of this visit: whoever comes back from another page finds it again. */
let lastWork: Work = emptyWork;

export function Home() {
  useLocale();
  const say = useSay();
  const router = useRouter();
  const { value: work, set, amend, undo, redo, canUndo, canRedo } = useHistory<Work>(() => lastWork);
  const drawing = useDrawing(work);
  const changed = work !== emptyWork;
  useEffect(() => {
    lastWork = work;
  }, [work]);
  // Whichever way somebody goes on to the generator, the icon comes along.
  useEffect(
    () => () => {
      if (lastWork !== emptyWork) sendWork(lastWork, "home");
    },
    [],
  );

  const look = useCallback((change: (design: IconDesign) => Partial<IconDesign>, label?: string) => set((now) => ({ ...now, design: { ...now.design, ...change(now.design) } }), label), [set]);

  const type = (typed: { emoji: string } | { text: string }) =>
    // Pixels painted over the old letter mean nothing on the new one.
    set((now) => ({ ...now, touches: { ...now.touches, 16: untouched }, design: { ...now.design, ...("emoji" in typed ? { source: "emoji" as const, emoji: typed.emoji } : { source: "text" as const, text: typed.text }) } }), "type");
  const preset = (chosen: Preset) => look((design) => withPreset(design, chosen));

  // A stroke flips its first pixel, and gives all others the same colour.
  const pen = useRef<number | null>(null);
  const stroke = ({ cells, start, first }: Stroke) => {
    if (!drawing) return;
    const data = drawing.sheet.data("tab", 16);
    const colours = pair(work.design);
    if (start || pen.current === null) pen.current = isInk(pixelAt(data, start ? first : cells[0]), colours) ? colours.ground : colours.ink;
    const colour = pen.current;
    // The whole stroke is one step for Undo.
    (start ? set : amend)((now) => ({ ...now, touches: { ...now.touches, 16: paint(now.touches[16], 16, cells, colour) } }));
  };

  const take = async (files: File[]) => {
    const [file] = files;
    const kind = await kindOf(file, file.name);
    if (kind === "zip" || kind === "ico") {
      sendFiles([file]);
      router.push("/inspector/");
      return;
    }
    try {
      set(await bringPicture({ name: file.name, blob: file }));
      toast.success(t("Your picture at 16 pixels"), { description: t("Open it in the generator to change its size and background.") });
    } catch (error) {
      toast.error(t(error instanceof Error ? error.message : "The image could not be decoded. It may be damaged or in an unsupported format."));
    }
  };
  const intake = useIntake({ accept: `${pictureTypes},.zip,application/zip`, onFiles: (files) => void take(files), dropText: say("Drop it to see it at 16 pixels") });

  // The browser tab wears the icon from the first change on.
  const [worn, setWorn] = useState(false);
  if (changed && !worn) setWorn(true);
  useEffect(() => {
    if (!worn || !drawing) return;
    const timer = setTimeout(() => wear(tabPicture(drawing.sheet, 16)), 40);
    return () => clearTimeout(timer);
  }, [worn, drawing]);
  useEffect(() => () => wear(null), []);

  useCommands([
    { id: "undo", title: say("Undo"), group: say("Edit"), keys: "mod+z", run: undo, when: canUndo },
    { id: "redo", title: say("Redo"), group: say("Edit"), keys: ["mod+shift+z", "mod+y"], run: redo, when: canRedo },
    { id: "picture", title: say("Use a picture"), group: say("File"), keys: "mod+o", run: intake.pick },
  ]);

  const name = useMemo(() => siteName(work.app), [work.app]);
  return (
    <>
      {intake.field}
      <Hero work={work} drawing={drawing} onType={type} onPreset={preset} onStroke={stroke} onPicture={intake.pick} onOpen={() => changed && sendWork(work, "home")} undo={undo} canUndo={canUndo} changed={changed} />
      <Places drawing={drawing} name={name} />
      <Tree work={work} drawing={drawing} />
      <OldFile onPick={intake.pick} />
    </>
  );
}
