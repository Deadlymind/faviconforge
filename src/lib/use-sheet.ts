"use client";
// Loads what a look needs and draws it. While a new font or picture is on its way the last finished
// drawing stays, so nothing flashes and no letter appears in the wrong font.
import { useEffect, useMemo, useState } from "react";
import { type LoadedAssets, needsOf, prepareAssets } from "./icon/assets";
import { makeSheet, type Sheet } from "./icon/sheet";
import type { IconLook } from "./icon/types";

export interface Drawing {
  look: IconLook;
  assets: LoadedAssets;
  sheet: Sheet;
}

const alike = (a: readonly unknown[], b: readonly unknown[]): boolean => a.every((value, index) => Object.is(value, b[index]));

export function useDrawing(look: IconLook): Drawing | null {
  const needs = needsOf(look);
  const [loaded, setLoaded] = useState<{ needs: readonly unknown[]; assets: LoadedAssets } | null>(null);
  const [shown, setShown] = useState<{ look: IconLook; assets: LoadedAssets } | null>(null);
  const ready = loaded !== null && alike(loaded.needs, needs);
  // The parts of the look that are drawn. A new site name, for example, is no reason to draw again.
  const { design, picture, touches } = look;
  const same = shown !== null && shown.look.design === design && shown.look.picture === picture && shown.look.touches === touches && shown.assets === loaded?.assets;
  if (ready && !same) setShown({ look: { design, picture, touches }, assets: loaded.assets });

  useEffect(() => {
    if (ready) return;
    let active = true;
    void prepareAssets(look).then((assets) => {
      if (active) setLoaded({ needs: needsOf(look), assets });
    });
    return () => {
      active = false;
    };
    // Loading is remembered per font and picture, so starting again with every change costs nothing.
  }, [ready, look]);

  return useMemo(() => shown && { ...shown, sheet: makeSheet(shown.look, shown.assets) }, [shown]);
}
