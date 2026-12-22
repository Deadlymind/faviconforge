"use client";
// The work of the generator as it lies on this device: what the privacy page tells and deletes.
import { asideOf, readKey, removeKey } from "@/kit";
import { recall } from "./handover";
import { countTouched } from "./icon/pixels";
import { emptyWork, readWork } from "./icon/work";
import { rememberIcon } from "./visit";

/** The name of the draft, and the shape it is kept in. */
export const draftName = "generator";
/** The same for the icon of the home page. */
export const homeDraft = "home";
export const draftVersion = 1;

/** Where the versions before the redesign kept the design. */
export const oldKeys = { design: "faviconforge:design:v1", app: "faviconforge:webapp:v1" } as const;

interface KeptWork {
  picture: string | null;
  painted: number;
  name: string;
}

async function look(key: string): Promise<KeptWork | null> {
  const kept = await readKey<{ value?: unknown }>(key);
  if (!kept?.value) return null;
  const work = readWork(kept.value);
  if (work === emptyWork) return null;
  return { picture: work.picture?.name ?? null, painted: countTouched(work.touches[16]) + countTouched(work.touches[32]), name: work.app.name };
}

const old = (): boolean => {
  try {
    return localStorage.getItem(oldKeys.design) !== null || localStorage.getItem(oldKeys.app) !== null;
  } catch {
    return false;
  }
};

export interface Kept {
  work: KeptWork | null;
  /** Another version from a second tab. */
  other: boolean;
  /** An icon from the home page. */
  home: boolean;
}

export async function keptWork(): Promise<Kept> {
  const [work, aside, home] = await Promise.all([look(draftName), look(asideOf(draftName)), look(homeDraft)]);
  return { work: work ?? (old() ? { picture: null, painted: 0, name: "" } : null), other: aside !== null, home: home !== null };
}

export async function clearWork(): Promise<void> {
  await Promise.all([removeKey(draftName), removeKey(homeDraft), recall()]);
  rememberIcon(emptyWork);
  try {
    localStorage.removeItem(oldKeys.design);
    localStorage.removeItem(oldKeys.app);
  } catch {
    // Without storage there was nothing in it.
  }
}
