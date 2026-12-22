"use client";
// Takes work from one page of the app to another: the icon from the home page into the generator, a
// dropped file into the inspector. It waits in memory for the next page, and on this device for a new tab.
import { readKey, removeKey, writeKey } from "@/kit";
import { readWork } from "./icon/work";
import type { Work } from "./icon/types";

const names = { work: "faviconforge.handover.work", files: "faviconforge.handover.files" } as const;
/** Something left behind long ago is not what somebody expects to find. */
const fresh = 60_000;
type Kind = keyof typeof names;
type Parcel = { at: number; content: unknown };
const waiting = new Map<Kind, Parcel>();

function send(kind: Kind, content: unknown): void {
  const parcel = { at: Date.now(), content };
  waiting.set(kind, parcel);
  void writeKey(names[kind], parcel).catch(() => undefined);
}

async function take(kind: Kind): Promise<unknown> {
  const parcel = waiting.get(kind) ?? (await readKey<Parcel>(names[kind]).catch(() => undefined));
  waiting.delete(kind);
  void removeKey(names[kind]).catch(() => undefined);
  return parcel && Date.now() - parcel.at < fresh ? parcel.content : undefined;
}

/** The page the work comes from. */
export type From = "home" | "inspector";
export const sendWork = (work: Work, from: From): void => send("work", { work, from });
export const takeWork = async (): Promise<{ work: Work; from: From } | null> => {
  const content = await take("work");
  if (typeof content !== "object" || content === null || !("work" in content)) return null;
  return { work: readWork(content.work), from: "from" in content && content.from === "inspector" ? "inspector" : "home" };
};
export const sendFiles = (files: readonly File[]): void => send("files", files);
export const takeFiles = async (): Promise<File[]> => {
  const content = await take("files");
  return Array.isArray(content) ? content.filter((file): file is File => file instanceof File) : [];
};
