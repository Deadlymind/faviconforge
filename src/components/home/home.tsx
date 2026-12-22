"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Stroke } from "@/components/board/board";
import { plural, t } from "@/i18n";
import { toast, useCommands, useDraft, useHistory, useIntake } from "@/kit";
import { sendFiles, sendWork } from "@/lib/handover";
import { useSay } from "@/lib/hooks";
import { kindOf, pictureTypes } from "@/lib/icon/assets";
import { bringPicture } from "@/lib/icon/bring";
import { designIn } from "@/lib/icon/open";
import { countTouched, packedHex, paint, pixelAt, unpacked, untouched } from "@/lib/icon/pixels";
import { type Preset, withPreset } from "@/lib/icon/presets";
import { siteName } from "@/lib/icon/snippets";
import type { IconDesign, Work } from "@/lib/icon/types";
import { changed as changedBy, emptyWork, readWork, sameIcon, sameMark } from "@/lib/icon/work";
import { draftVersion, homeDraft } from "@/lib/kept";
import { tabPicture, wear } from "@/lib/live";
import { useDrawing } from "@/lib/use-sheet";
import { holdIcon, iconOfVisit, iconToTake, rememberIcon } from "@/lib/visit";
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

export function Home() {
  useLocale();
  const say = useSay();
  const router = useRouter();
  const { value: work, set, amend, undo, redo, reset, canUndo, canRedo } = useHistory<Work>(iconOfVisit);
  const drawing = useDrawing(work);
  const changed = work !== emptyWork;
  // A reload loses nothing, and neither does a second tab.
  useDraft<Work>(
    homeDraft,
    changed || canUndo || canRedo ? work : null,
    (value) => {
      const kept = readWork(value);
      // Brought back from another page of this visit: it is on the screen already.
      if (sameIcon(kept, work)) return;
      holdIcon(kept);
      reset(kept);
    },
    draftVersion,
  );
  useEffect(() => rememberIcon(work), [work]);
  // Whichever way somebody goes on to the generator, the icon comes along.
  useEffect(
    () => () => {
      const icon = iconToTake();
      if (icon) sendWork(icon, "home");
    },
    [],
  );

  // Pixels painted over the old mark mean nothing on another one. They are not taken away in silence.
  const painted = countTouched(work.touches[16]);
  const type = (typed: { emoji: string } | { text: string }) => {
    const mark: Partial<IconDesign> = "emoji" in typed ? { source: "emoji", emoji: typed.emoji } : { source: "text", text: typed.text };
    // The fourth letter has no room. It changes nothing, so the painted pixels stay as well.
    if (sameMark(work.design, { ...work.design, ...mark })) return;
    set((now) => ({ ...now, touches: { ...now.touches, 16: untouched }, design: { ...now.design, ...mark } }), "type");
    if (painted) toast(plural(painted, "Removed {count} painted pixel", "Removed {count} painted pixels"), { description: t("They belonged to the mark that was here before."), action: { label: t("Undo"), onClick: undo } });
  };
  const preset = (chosen: Preset) =>
    set((now) => {
      const design = changedBy(now.design, withPreset(now.design, chosen));
      return design === now.design ? now : { ...now, design };
    });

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

  /** The button at the old icon asks for a file to be taken apart, the one at the top for a picture. */
  const [apart, setApart] = useState(false);
  const take = async ([file]: File[], picked: boolean) => {
    try {
      const kind = await kindOf(file, file.name);
      const design = kind === "zip" ? await designIn(file) : null;
      if (design) {
        holdIcon(work);
        sendWork(design, "zip", file.name);
        router.push("/generator/");
        return;
      }
      if (kind === "zip" || kind === "ico" || (picked && apart)) {
        sendFiles([file]);
        router.push("/inspector/");
        return;
      }
      set(await bringPicture({ name: file.name, blob: file }));
      toast.success(t("Your picture at 16 pixels"), { description: t("Open it in the generator to change its size and background."), action: { label: t("Undo"), onClick: undo } });
      window.scrollTo({ top: 0 });
    } catch (error) {
      toast.error(t(error instanceof Error ? error.message : "The image could not be decoded. It may be damaged or in an unsupported format."));
    }
  };
  const intake = useIntake({ accept: `${pictureTypes},.zip,application/zip`, onFiles: (files, how) => void take(files, how === "picked"), dropText: say("Drop it to see it at 16 pixels") });
  const pick = (toInspect: boolean) => {
    setApart(toInspect);
    intake.pick();
  };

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
    { id: "picture", title: say("Use a picture"), group: say("File"), keys: "mod+o", run: () => pick(false) },
  ]);

  const name = useMemo(() => siteName(work.app), [work.app]);
  return (
    <>
      {intake.field}
      <Hero work={work} drawing={drawing} onType={type} onPreset={preset} onStroke={stroke} onPicture={() => pick(false)} onOpen={() => changed && sendWork(work, "home")} undo={undo} canUndo={canUndo} changed={changed} />
      <Places drawing={drawing} name={name} />
      <Tree work={work} drawing={drawing} />
      <OldFile onPick={() => pick(true)} />
    </>
  );
}
