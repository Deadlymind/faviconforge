"use client";
// What the workspace opens with: the draft of the last visit, then whatever was brought along. That is
// the icon from the home page, or colours and letters in the address. It is a step that can be undone.
// And with nothing of the visitor's own open here, it is the icon that is open in the classic design.
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { t } from "@/i18n";
import { type Draft, type History, toast, useClassicWork, useDraft } from "@/kit";
import { classicIcon, classicName, isKnown, know, textOf, workOf } from "@/lib/classic";
import { takeWork } from "@/lib/handover";
import { draftName, draftVersion } from "@/lib/kept";
import type { Work } from "@/lib/icon/types";
import { emptyWork, readAddress, readWork, sameIcon } from "@/lib/icon/work";

/** This icon came from the classic design, and nobody has changed it since. */
const isFromClassic = (work: Work): boolean => !work.picture && !work.touches[16].length && !work.touches[32].length && isKnown(textOf(work));

export function useOpening({ value: work, set, reset, undo, canUndo, canRedo }: History<Work>): Draft {
  // Starting over is a change like any other: the beginning is kept then, in place of what was there.
  const nothing = work === emptyWork && !canUndo && !canRedo;
  const draft = useDraft<Work>(draftName, nothing ? null : work, (value) => reset(readWork(value)), draftVersion);
  const { ready } = draft;
  const opened = useRef(false);
  /** What was brought along is open. */
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (!ready || opened.current) return;
    opened.current = true;
    /** Somebody's own design lies here already. */
    const had = work !== emptyWork;
    const back = had ? { description: t("The one you had here before is one step back."), action: { label: t("Undo"), onClick: undo } } : {};
    const address = new URL(location.href);
    const wanted = readAddress(address.search);
    if (wanted) {
      for (const key of ["text", "emoji", "bg", "bg2", "ink"]) address.searchParams.delete(key);
      history.replaceState(history.state, "", address);
      set((now) => ({ ...now, touches: emptyWork.touches, design: { ...now.design, ...wanted } }));
      if (had) toast(t("The icon from the link is open"), back);
    }
    void takeWork()
      .then((brought) => {
        // The icon of the home page was here before: what has become of it since then is worth more.
        if (!brought || (brought.again && had)) return;
        if (brought.from === "zip") {
          set(brought.work);
          toast.success(t("Opened the design in {name}", { name: brought.name }), back);
          return;
        }
        if (sameIcon(brought.work, work)) return;
        set((now) => ({ ...brought.work, app: now.app }));
        if (brought.from === "inspector") toast.success(t("The old icon is the start of a new set"), { ...back, description: t("Its small pictures are kept as they are. The missing sizes are made from the largest one.") });
        else if (had) toast(t("Your icon from the home page is open"), back);
      })
      .finally(() => setSettled(true));
  }, [ready, work, set, undo]);

  useClassicWork(classicName, {
    ready: settled,
    empty: work === emptyWork || isFromClassic(work),
    read: () => {
      const text = classicIcon();
      if (text === null || text !== textOf(work)) return text;
      // The same icon is open here, so there is nothing to offer.
      know(text);
      return null;
    },
    // The kit then notes that this icon is known here. The draft must have it before that, or a page that goes away
    // in the same moment would lose it for good.
    open: (text) => flushSync(() => (nothing ? reset : set)(workOf(text))),
  });
  return draft;
}
