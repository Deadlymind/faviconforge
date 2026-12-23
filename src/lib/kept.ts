"use client";
// The work of the generator as it lies on this device: what the privacy page tells and deletes.
import { asideOf, earlyOf, readKey, removeKeys, writeKeys } from "@/kit";
import { classicIcon, clearClassic } from "./classic";
import { recall } from "./handover";
import { countTouched } from "./icon/pixels";
import { emptyWork, readWork } from "./icon/work";
import { iconOfVisit, rememberIcon } from "./visit";

/** The name of the draft, and the shape it is kept in. */
export const draftName = "generator";
/** The same for the icon of the home page. */
export const homeDraft = "home";
export const draftVersion = 1;

interface KeptWork {
  picture: string | null;
  painted: number;
  name: string;
}

type Stored = { at?: number; value?: unknown };
async function look(key: string): Promise<KeptWork | null> {
  const kept = await readKey<Stored>(key);
  if (!kept?.value) return null;
  const work = readWork(kept.value);
  if (work === emptyWork) return null;
  return { picture: work.picture?.name ?? null, painted: countTouched(work.touches[16]) + countTouched(work.touches[32]), name: work.app.name };
}

/** Every place a draft can lie in: the newest version, the one of another tab, and what was made before the stored one had been read. */
const placesOf = (name: string): string[] => [name, asideOf(name), earlyOf(name)];

export interface Kept {
  work: KeptWork | null;
  /** Another version from a second tab. */
  other: boolean;
  /** An icon from the home page. */
  home: boolean;
  /** The icon that is open in the classic design. */
  classic: boolean;
}

export async function keptWork(): Promise<Kept> {
  const [[work, aside, early], home] = await Promise.all([draftName, homeDraft].map((name) => Promise.all(placesOf(name).map(look))));
  return { work: work ?? early, other: aside !== null || (work !== null && early !== null), home: home.some(Boolean), classic: classicIcon() !== null };
}

/** Deletes all of it, in both designs. What comes back can bring it back, as long as the page is open. */
export async function clearWork(): Promise<() => Promise<void>> {
  const keys = [draftName, homeDraft].flatMap(placesOf);
  const values = await Promise.all(keys.map((key) => readKey<Stored>(key)));
  const icon = iconOfVisit();
  await Promise.all([removeKeys(keys), recall()]);
  rememberIcon(emptyWork);
  const restoreClassic = clearClassic();
  return async () => {
    await writeKeys(keys.flatMap((key, index) => (values[index] === undefined ? [] : [[key, values[index]] as const])));
    restoreClassic();
    rememberIcon(icon);
  };
}
