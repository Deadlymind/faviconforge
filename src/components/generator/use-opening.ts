"use client";
// What the workspace opens with: the draft of the last visit, then whatever was brought along. That is
// the icon from the home page, or colours and letters in the address. It is a step that can be undone.
import { useEffect, useRef } from "react";
import { t } from "@/i18n";
import { type Draft, type History, toast, useDraft } from "@/kit";
import { takeWork } from "@/lib/handover";
import { draftName, draftVersion, oldKeys } from "@/lib/kept";
import type { Work } from "@/lib/icon/types";
import { emptyWork, readAddress, readWork } from "@/lib/icon/work";

/** The design that the version before this one kept, or null. */
function readOld(): Work | null {
  try {
    const design = localStorage.getItem(oldKeys.design);
    const app = localStorage.getItem(oldKeys.app);
    if (!design && !app) return null;
    const work = readWork({ design: JSON.parse(design ?? "null") as unknown, app: JSON.parse(app ?? "null") as unknown });
    // It never kept pictures.
    return work.design.source === "image" ? { ...work, design: { ...work.design, source: "text" } } : work;
  } catch {
    return null;
  }
}

export function forgetOld(): void {
  try {
    localStorage.removeItem(oldKeys.design);
    localStorage.removeItem(oldKeys.app);
  } catch {
    // Without storage there is nothing to forget.
  }
}

export function useOpening({ value: work, set, reset, undo, canUndo, canRedo }: History<Work>): Draft {
  // Starting over is a change like any other: the beginning is kept then, in place of the old design.
  const nothing = work === emptyWork && !canUndo && !canRedo;
  const draft = useDraft<Work>(draftName, nothing ? null : work, (value) => reset(readWork(value)), draftVersion);
  const { ready, savedAt } = draft;
  const opened = useRef(false);

  useEffect(() => {
    if (!ready || opened.current) return;
    opened.current = true;
    const old = savedAt === null ? readOld() : null;
    if (old) reset(old);
    /** Somebody's own design lies here already. */
    const had = (old ?? work) !== emptyWork;
    const address = new URL(location.href);
    const wanted = readAddress(address.search);
    if (wanted) {
      for (const key of ["text", "emoji", "bg", "bg2", "ink"]) address.searchParams.delete(key);
      history.replaceState(history.state, "", address);
      set((now) => ({ ...now, touches: emptyWork.touches, design: { ...now.design, ...wanted } }));
    }
    void takeWork().then((brought) => {
      // The icon of the home page was here before: what has become of it since then is worth more.
      if (!brought || (brought.again && had)) return;
      set((now) => ({ ...brought.work, app: now.app }));
      const back = had ? { action: { label: t("Undo"), onClick: undo } } : {};
      if (brought.from === "inspector") toast.success(t("The old icon is the start of a new set"), { description: t("Its small pictures are kept as they are. The missing sizes are made from the largest one."), ...back });
      else if (had) toast(t("Your icon from the home page is open"), { description: t("The one you had here before is one step back."), ...back });
    });
  }, [ready, savedAt, work, reset, set, undo]);

  // Once the new draft is written, the one of the old version has done its duty.
  useEffect(() => {
    if (savedAt !== null) forgetOld();
  }, [savedAt]);
  return draft;
}
