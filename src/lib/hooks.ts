"use client";
import { type RefObject, useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { t } from "@/i18n";
import { readableSize } from "@/kit";
import { useLocale } from "@/use-locale";
import { englishSize } from "./size";

const never = () => () => undefined;

/** False on the server and while the page wakes up, true from then on. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}

/**
 * Writes the size of a file with the digits and the comma of this browser. The server does not know which browser asks,
 * so until the page is awake it is written in English: React throws a page away when its first text is not the server's.
 */
export const useSize = (): ((bytes: number) => string) => (useMounted() ? readableSize : englishSize);

function useMedia(query: string): boolean {
  const listen = useCallback(
    (changed: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", changed);
      return () => list.removeEventListener("change", changed);
    },
    [query],
  );
  return useSyncExternalStore(
    listen,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Screens with two or more dots per pixel. Browsers show the 32 px icon in the tab there. */
export const useDense = (): boolean => useMedia("(min-resolution: 1.5dppx)");

/** Somebody works with a finger: nothing is clicked there, and no arrow keys are at hand. */
export const useTouch = (): boolean => useMedia("(hover: none) and (pointer: coarse)");

export const calm = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Turns true when the element comes near the window, or earlier once the page has nothing better to do. */
export function useSeen(ref: RefObject<Element | null>, margin = "500px"): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || seen) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setSeen(true);
      },
      { rootMargin: margin },
    );
    observer.observe(element);
    let idle = 0;
    const rest = setTimeout(() => {
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(() => setSeen(true));
      else setSeen(true);
    }, 600);
    return () => {
      observer.disconnect();
      clearTimeout(rest);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, [ref, seen, margin]);
  return seen;
}

/** Translates, and is another function after the language has changed, so that memos and effects notice. */
export function useSay(): (text: string, values?: Record<string, string | number>) => string {
  const lang = useLocale();
  // The language is not used in here: t() reads it. It makes the function a new one.
  return useCallback((text, values) => (lang ? t(text, values) : text), [lang]);
}
