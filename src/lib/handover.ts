"use client";
// Takes work from one page of the app to another: the icon from the home page into the generator, a
// dropped file into the inspector. It waits in memory for the next page, and on this device for a new tab.
import { readKey, removeKeys, writeKey } from "@/kit";
import { readWork } from "./icon/work";
import type { Work } from "./icon/types";

const names = { work: "faviconforge.handover.work", files: "faviconforge.handover.files" } as const;
/** Something another tab left behind long ago is not what somebody expects to find. */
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
  const here = waiting.get(kind);
  waiting.delete(kind);
  const stored = here ? undefined : await readKey<Parcel>(names[kind]).catch(() => undefined);
  void removeKeys([names[kind]]).catch(() => undefined);
  if (here) return here.content;
  return stored && Date.now() - stored.at < fresh ? stored.content : undefined;
}

/** Where the work comes from: another page, or a ZIP that was made here before. */
const origins = ["home", "inspector", "zip"] as const;
export type From = (typeof origins)[number];
type Sent = { work: Work; from: From; name: string };
export const sendWork = (work: Work, from: From, name = ""): void => send("work", { work, from, name } satisfies Sent);
let taken: unknown = null;
/** The work that was sent. `again` says that the very same one was fetched before. */
export const takeWork = async (): Promise<(Sent & { again: boolean }) | null> => {
  const content = (await take("work")) as Partial<Record<keyof Sent, unknown>> | null | undefined;
  if (typeof content !== "object" || !content?.work) return null;
  const again = content.work === taken;
  taken = content.work;
  return { work: readWork(content.work), from: origins.find((one) => one === content.from) ?? "home", name: String(content.name ?? ""), again };
};
export const sendFiles = (files: readonly File[]): void => send("files", files);
export const takeFiles = async (): Promise<File[]> => {
  const content = await take("files");
  return Array.isArray(content) ? content.filter((file): file is File => file instanceof File) : [];
};
/** Nothing is on its way any more, neither here nor on this device. */
export const recall = async (): Promise<void> => {
  waiting.clear();
  await removeKeys(Object.values(names));
};
