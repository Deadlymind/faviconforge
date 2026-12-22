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

export function useOpening({ value: work, set, reset, undo }: History<Work>): Draft {
  const draft = useDraft<Work>(draftName, work === emptyWork ? null : work, (value) => reset(readWork(value)), draftVersion);
  const { ready, savedAt } = draft;
  const had = useRef(false);
  const opened = useRef(false);

  useEffect(() => {
    if (!ready || opened.current) return;
    opened.current = true;
    had.current = savedAt !== null;
    if (!had.current) {
      const old = readOld();
      if (old) {
        reset(old);
        had.current = true;
      }
    }
    const address = new URL(location.href);
    const wanted = readAddress(address.search);
    if (wanted) {
      for (const key of ["text", "emoji", "bg", "bg2", "ink"]) address.searchParams.delete(key);
      history.replaceState(history.state, "", address);
      set((now) => ({ ...now, touches: emptyWork.touches, design: { ...now.design, ...wanted } }));
    }
    void takeWork().then((brought) => {
      if (!brought) return;
      set((now) => ({ ...brought.work, app: now.app }));
      const back = had.current ? { action: { label: t("Undo"), onClick: undo } } : {};
      if (brought.from === "inspector") toast.success(t("The old icon is the start of a new set"), { description: t("Its small pictures are kept as they are. The missing sizes are made from the largest one."), ...back });
      else if (had.current) toast(t("Your icon from the home page is open"), { description: t("The one you had here before is one step back."), ...back });
    });
  }, [ready, savedAt, reset, set, undo]);

  // Once the new draft is written, the one of the old version has done its duty.
  useEffect(() => {
    if (savedAt !== null) forgetOld();
  }, [savedAt]);
  return draft;
}
