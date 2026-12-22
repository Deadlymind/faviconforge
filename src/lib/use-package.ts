"use client";
// The finished files, built a moment after the last change. A ZIP that somebody asks for before that
// is built on the spot: what they get is always what they see.
import { useCallback, useEffect, useMemo, useState } from "react";
import { t } from "@/i18n";
import { save, toast } from "@/kit";
import type { IconPackage, ZipLayout } from "./icon/package";
import { prepareAssets } from "./icon/assets";
import type { Work } from "./icon/types";
import type { Drawing } from "./use-sheet";

export type Built = {
  pkg: IconPackage | null;
  /** The files belong to the work as it is now. */
  current: boolean;
  failed: boolean;
  busy: boolean;
  /** The files of the work as it is now, built on the spot when they are not there yet. */
  make: () => Promise<IconPackage>;
  download: (layout: ZipLayout) => Promise<void>;
};

const build = async (work: Work): Promise<IconPackage> => {
  const [{ buildPackage }, assets] = await Promise.all([import("./icon/package"), prepareAssets(work)]);
  return buildPackage(work, assets);
};

export function usePackage(work: Work, drawing: Drawing | null, enabled = true, wait = 300): Built {
  const [built, setBuilt] = useState<{ of: Work; pkg: IconPackage } | null>(null);
  const [failedFor, setFailedFor] = useState<Work | null>(null);
  const [busy, setBusy] = useState(false);
  const drawn = drawing !== null && drawing.look.design === work.design && drawing.look.picture === work.picture && drawing.look.touches === work.touches;

  useEffect(() => {
    if (!enabled || !drawn) return;
    let active = true;
    const timer = setTimeout(() => {
      build(work).then(
        (pkg) => {
          if (active) setBuilt({ of: work, pkg });
        },
        () => {
          if (active) setFailedFor(work);
        },
      );
    }, wait);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [work, drawn, enabled, wait]);

  const ready = built?.of === work ? built.pkg : null;
  const make = useCallback(async () => ready ?? build(work), [ready, work]);
  const download = useCallback(
    async (layout: ZipLayout) => {
      setBusy(true);
      try {
        const pkg = await make();
        const { zipNames, zipPackage } = await import("./icon/package");
        const zip = await zipPackage(pkg, layout, work);
        save(new Blob([zip], { type: "application/zip" }), zipNames[layout]);
      } catch {
        toast.error(t("The ZIP could not be created."), { description: t("Reload the page and try again. Your work is kept.") });
      } finally {
        setBusy(false);
      }
    },
    [make, work],
  );

  return useMemo(() => ({ pkg: built?.pkg ?? null, current: ready !== null, failed: failedFor === work, busy, make, download }), [built, ready, failedFor, work, busy, make, download]);
}
