"use client";
// The work of the generator as it lies on this device: what the privacy page tells and deletes.
import { asideOf, readKey, removeKey } from "@/kit";
import { countTouched } from "./icon/pixels";
import { emptyWork, readWork } from "./icon/work";

/** The name of the draft, and the shape it is kept in. */
export const draftName = "generator";
export const draftVersion = 1;

/** Where the versions before the redesign kept the design. */
export const oldKeys = { design: "faviconforge:design:v1", app: "faviconforge:webapp:v1" } as const;

export interface KeptWork {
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

export async function keptWork(): Promise<{ work: KeptWork | null; other: boolean }> {
  const [work, aside] = await Promise.all([look(draftName), look(asideOf(draftName))]);
  return { work: work ?? (old() ? { picture: null, painted: 0, name: "" } : null), other: aside !== null };
}

export async function clearWork(): Promise<void> {
  await removeKey(draftName);
  try {
    localStorage.removeItem(oldKeys.design);
    localStorage.removeItem(oldKeys.app);
  } catch {
    // Without storage there was nothing in it.
  }
}
