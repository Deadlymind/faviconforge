"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { notify, notifyError } from "./notifications";
import { t } from "@/i18n";
import { useLocale } from "@/use-locale";
import { analyzeCrispness, type Crispness, type SmallFix } from "@/lib/icon/analyze";
import { loadImageFile, prepareAssets, releaseImage } from "@/lib/icon/assets";
import { normalizeHex } from "@/lib/icon/color";
import { resolveLayout } from "@/lib/icon/layout";
import { buildPackage, renderPreviews, type IconPackage, type PreviewSet } from "@/lib/icon/package";
import { renderIcon, type RenderAssets } from "@/lib/icon/render";
import { svgSupport, type SvgSupport } from "@/lib/icon/svg";
import {
  defaultDesign,
  defaultWebApp,
  type IconDesign,
  type ImageAsset,
  type SmallVariant,
  type WebAppSettings,
} from "@/lib/icon/types";

const DESIGN_KEY = "faviconforge:design:v1";
const APP_KEY = "faviconforge:webapp:v1";

const noop = () => () => {};

/** False during server rendering and hydration, true afterwards. */
export function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

function readJson(key: string): Record<string, unknown> | null {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or disabled; the generator works without it.
  }
}

/** Saved design, overridden by ?text=, ?emoji=, ?bg= and ?ink= from the landing page. */
function initialDesign(params: { get(name: string): string | null }): IconDesign {
  const stored = readJson(DESIGN_KEY) as Partial<IconDesign> | null;
  let design: IconDesign = {
    ...defaultDesign,
    ...stored,
    small: { ...defaultDesign.small, ...(stored?.small ?? {}) },
  };
  // An uploaded image is never stored, so a saved "image" source starts empty.
  if (design.source === "image") design = { ...design, source: defaultDesign.source };

  const text = params.get("text");
  const emoji = params.get("emoji");
  const bg = normalizeHex(params.get("bg") ?? "");
  const bg2 = normalizeHex(params.get("bg2") ?? "");
  const ink = normalizeHex(params.get("ink") ?? "");
  // Array.from keeps emoji and other two-unit characters whole.
  if (text) design = { ...design, source: "text", text: Array.from(text).slice(0, 6).join("") };
  if (ink) design = { ...design, textColor: ink };
  if (emoji) design = { ...design, source: "emoji", emoji: emoji.slice(0, 16) };
  if (bg && bg2) design = { ...design, bgMode: "gradient", bgColor: bg, bgColor2: bg2 };
  else if (bg) design = { ...design, bgMode: "solid", bgColor: bg };
  return design;
}

// Store the source of the name separately. A user can deliberately type the
// same text as the example, in any language, and keep it across visits.
const initialSettings = { ...defaultWebApp, useDefaultName: true };

function initialApp() {
  const saved = readJson(APP_KEY) as Partial<typeof initialSettings> | null;
  return {
    ...defaultWebApp,
    ...saved,
    useDefaultName: saved?.useDefaultName ?? (saved?.name === undefined || saved.name === defaultWebApp.name),
  };
}

export interface RenderState {
  /** The design these renders were made from. */
  design: IconDesign;
  assets: RenderAssets;
  previews: PreviewSet;
  crispness: Crispness;
  /** 16 px icon with the suggested fixes applied, when there are any to offer. */
  proposed16: string | null;
  svg: SvgSupport;
}

interface BuiltPackage {
  pkg: IconPackage;
  lang: string;
  /** What the files were generated from. */
  renders: RenderState;
  app: WebAppSettings;
}

export function useGenerator(params: { get(name: string): string | null }) {
  const lang = useLocale();
  const [design, setDesign] = useState<IconDesign>(() => initialDesign(params));
  const [settings, setSettings] = useState(initialApp);
  const defaultName = t("My Site");
  const app = useMemo(() => {
    const { useDefaultName, ...values } = settings;
    return useDefaultName ? { ...values, name: defaultName } : values;
  }, [settings, defaultName]);
  const [image, setImage] = useState<(ImageAsset & { isSample: boolean }) | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [renders, setRenders] = useState<RenderState | null>(null);
  const [built, setBuilt] = useState<BuiltPackage | null>(null);
  const fontWarned = useRef(false);

  // The landing page's ?text=…&bg=… seeds the design once. Drop the query afterwards, or a reload
  // (or a bookmark of this address) would put those values back over the user's own edits.
  useEffect(() => {
    const url = new URL(window.location.href);
    const seeds = ["text", "emoji", "bg", "bg2", "ink"];
    if (!seeds.some((key) => url.searchParams.has(key))) return;
    for (const key of seeds) url.searchParams.delete(key);
    window.history.replaceState(window.history.state, "", url);
  }, []);
  const imageRef = useRef<ImageAsset | null>(null);

  const update = useCallback((patch: Partial<IconDesign>) => setDesign((d) => ({ ...d, ...patch })), []);
  const updateSmall = useCallback(
    (patch: Partial<SmallVariant>) => setDesign((d) => ({ ...d, small: { ...d.small, ...patch } })),
    [],
  );
  const updateApp = useCallback((patch: Partial<WebAppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch, useDefaultName: prev.useDefaultName && patch.name === undefined }));
  }, []);

  const applyFixes = useCallback((fixes: SmallFix[]) => {
    setDesign((d) => {
      const small = { ...d.small, enabled: true };
      for (const fix of fixes) small[fix] = true;
      return { ...d, small };
    });
  }, []);

  const reset = useCallback(() => {
    setDesign(defaultDesign);
    setSettings(initialSettings);
  }, []);

  const chooseImage = useCallback(async (file: File, isSample = false) => {
    setImageBusy(true);
    try {
      const asset = await loadImageFile(file);
      releaseImage(imageRef.current);
      imageRef.current = asset;
      setImage({ ...asset, isSample });
      setDesign((d) => ({ ...d, source: "image" }));
    } catch (error) {
      notifyError(error, "The image could not be opened.");
    } finally {
      setImageBusy(false);
    }
  }, []);

  const removeImage = useCallback(() => {
    releaseImage(imageRef.current);
    imageRef.current = null;
    setImage(null);
  }, []);

  useEffect(() => () => releaseImage(imageRef.current), []);

  useEffect(() => writeJson(DESIGN_KEY, design), [design]);
  useEffect(() => writeJson(APP_KEY, settings), [settings]);

  // Live previews: redraw on the next frame after every change.
  useEffect(() => {
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      prepareAssets(design, image)
        .then((assets) => {
          if (cancelled) return;
          if (assets.fontFailed && !fontWarned.current) {
            fontWarned.current = true;
            notify("warning", "The font could not be loaded, so your system font is used instead. Check your connection and reload.");
          }
          const crispness = analyzeCrispness(design, assets);
          let proposed16: string | null = null;
          if (!design.small.enabled && crispness.suggested.length > 0) {
            const small = { ...design.small, enabled: true };
            for (const fix of crispness.suggested) small[fix] = true;
            const proposed = { ...design, small };
            proposed16 = renderIcon(16, resolveLayout(proposed, "small"), proposed, assets).toDataURL("image/png");
          }
          setRenders({
            design,
            assets,
            previews: renderPreviews(design, assets),
            crispness,
            proposed16,
            svg: svgSupport(design, assets),
          });
        })
        .catch((error: unknown) => {
          if (!cancelled) notifyError(error, "The icon could not be drawn.");
        });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [design, image]);

  // The downloadable files: rebuilt shortly after the design settles.
  useEffect(() => {
    if (!renders) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      buildPackage(renders.design, renders.assets, app)
        .then((pkg) => {
          if (!cancelled) setBuilt({ pkg, renders, app, lang });
        })
        .catch((error: unknown) => {
          if (!cancelled) notifyError(error, "The files could not be generated.");
        });
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [renders, app, lang]);

  const fresh = built !== null && built.renders === renders && built.app === app && built.lang === lang;

  /** The files for the design as it is right now, generating them first if needed. */
  const getPackage = useCallback(async (): Promise<IconPackage | null> => {
    if (!renders) return null;
    if (built && fresh) return built.pkg;
    return buildPackage(renders.design, renders.assets, app);
  }, [built, fresh, renders, app]);

  return {
    design,
    app,
    image,
    imageBusy,
    renders,
    /** Most recently generated files; `packageFresh` is false while newer ones are on the way. */
    pkg: built?.pkg ?? null,
    packageFresh: fresh,
    getPackage,
    update,
    updateSmall,
    updateApp,
    applyFixes,
    reset,
    chooseImage,
    removeImage,
  };
}

export type Generator = ReturnType<typeof useGenerator>;
