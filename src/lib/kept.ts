"use client";
// The work of the generator as it lies on this device: what the privacy page tells and deletes.
import { asideOf, readKey, removeKeys, writeKeys } from "@/kit";
import { pocket } from "@/kit/store";
import { recall } from "./handover";
import { countTouched } from "./icon/pixels";
import { emptyWork, readWork } from "./icon/work";
import { iconOfVisit, rememberIcon } from "./visit";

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

type Stored = { at?: number; value?: unknown };
/** A page that is closing has no time for the store and leaves a copy beside it. The newer one counts. */
async function stored(key: string): Promise<Stored | undefined> {
  const copy = pocket.read(key) as Stored | null;
  const kept = await readKey<Stored>(key);
  return copy && (copy.at ?? 0) > (kept?.at ?? 0) ? copy : kept;
}

async function look(key: string): Promise<KeptWork | null> {
  const kept = await stored(key);
  if (!kept?.value) return null;
  const work = readWork(kept.value);
  if (work === emptyWork) return null;
  return { picture: work.picture?.name ?? null, painted: countTouched(work.touches[16]) + countTouched(work.touches[32]), name: work.app.name };
}

/** What the old version left behind, by its keys. */
function old(): [key: string, value: string][] {
  try {
    return Object.values(oldKeys).flatMap((key) => {
      const value = localStorage.getItem(key);
      return value === null ? [] : [[key, value] as [string, string]];
    });
  } catch {
    return [];
  }
}

export interface Kept {
  work: KeptWork | null;
  /** Another version from a second tab. */
  other: boolean;
  /** An icon from the home page. */
  home: boolean;
}

export async function keptWork(): Promise<Kept> {
  const [work, aside, home] = await Promise.all([look(draftName), look(asideOf(draftName)), look(homeDraft)]);
  return { work: work ?? (old().length ? { picture: null, painted: 0, name: "" } : null), other: aside !== null, home: home !== null };
}

/** Forgets the design that a version before the redesign kept. */
export function forgetOld(): void {
  try {
    localStorage.removeItem(oldKeys.design);
    localStorage.removeItem(oldKeys.app);
  } catch {
    // Without storage there is nothing to forget.
  }
}

/** Deletes all of it. What comes back can bring it back, as long as the page is open. */
export async function clearWork(): Promise<() => Promise<void>> {
  const keys = [draftName, homeDraft].flatMap((name) => [name, asideOf(name)]);
  const values = await Promise.all(keys.map(stored));
  const icon = iconOfVisit();
  const left = old();
  await Promise.all([removeKeys(keys), recall()]);
  rememberIcon(emptyWork);
  forgetOld();
  return async () => {
    await writeKeys(keys.flatMap((key, index) => (values[index] === undefined ? [] : [[key, values[index]] as const])));
    for (const [key, value] of left) localStorage.setItem(key, value);
    rememberIcon(icon);
  };
}
