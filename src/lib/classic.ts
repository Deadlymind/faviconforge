// What the classic design of this app keeps at the same address. It belongs to that design: this one reads it, and
// never changes, moves or deletes it. Only the button on the privacy page takes everything away.
import { fromClassic } from "@/kit/classic";
import type { Work } from "./icon/types";
import { readWork } from "./icon/work";

const keys = { design: "faviconforge:design:v1", app: "faviconforge:webapp:v1" } as const;
/** The name under which this design notes what it has seen of it. */
export const classicName = "icon";

/** What both entries hold before anybody has changed something: the classic design writes them on every visit. */
const beginning = {
  design: { bgMode: "gradient", bgColor: "#ff8a1f", bgColor2: "#e5380b", gradientAngle: 160, scale: 58, borderColor: "#1b2233" },
  app: { name: "My Site", themeColor: "#e5380b" },
};

type Loose = Record<string, unknown>;
const parsed = (text: string | null): Loose => {
  const value: unknown = JSON.parse(text ?? "null");
  return typeof value === "object" && value !== null ? (value as Loose) : {};
};

/** The icon that is open in the classic design, in the shape of this one. */
function readClassic(design: Loose, app: Loose): Work {
  // It keeps no pictures, and begins with its letter again when one was open.
  const letters = design.source === "image" ? { source: "text" } : {};
  const work = readWork({ design: { ...beginning.design, ...design, ...letters }, app: { ...beginning.app, ...app } });
  const { name, themeColor } = work.app;
  // An example name, and a colour nobody chose. Here both follow the site and the icon until somebody types one.
  const example = app.useDefaultName ?? name === beginning.app.name;
  return { ...work, app: { ...work.app, name: example ? "" : name, themeColor: themeColor === beginning.app.themeColor ? "" : themeColor } };
}

/** An icon and its site as text. It changes when one of them does. */
export const textOf = ({ design, app }: Work): string => JSON.stringify({ design, app });
export const workOf = (text: string): Work => readWork(JSON.parse(text));

/** The icon that is open in the classic design, or null when nobody has changed anything there. */
export function classicIcon(read: (key: string) => string | null = (key) => localStorage.getItem(key)): string | null {
  try {
    const [design, app] = [read(keys.design), read(keys.app)];
    if (design === null && app === null) return null;
    const text = textOf(readClassic(parsed(design), parsed(app)));
    return text === textOf(readClassic({}, {})) ? null : text;
  } catch {
    // No storage, or something in it that is not ours.
    return null;
  }
}

/** Whether this version of the classic icon has been opened here before. */
export const isKnown = (text: string): boolean => !fromClassic(classicName, [text], String).news.length;
/** From now on this version is known here. Null forgets which one it was. */
export const know = (text: string | null): void => fromClassic(classicName, text === null ? [] : [text], String).taken();

/** Deletes what the classic design keeps. What comes back puts it there again. */
export function clearClassic(): () => void {
  const text = classicIcon();
  const seen = text !== null && isKnown(text);
  const kept = Object.values(keys).map((key) => [key, localStorage.getItem(key)] as const);
  for (const [key] of kept) localStorage.removeItem(key);
  know(null);
  return () => {
    for (const [key, value] of kept) if (value !== null) localStorage.setItem(key, value);
    if (seen) know(text);
  };
}
