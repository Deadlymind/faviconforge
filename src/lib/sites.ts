import type { Art } from "./art";

/** Websites that do not exist, for the tabs and phones around the visitor's own icon. */
export const sites: readonly { icon: Art; title: string }[] = [
  { icon: "duck", title: "Duck Weather" },
  { icon: "soup", title: "Soup of the Day" },
  { icon: "moon", title: "Moon Timetable" },
  { icon: "sock", title: "Left Socks Only" },
  { icon: "cactus", title: "Cactus Care" },
  { icon: "letter", title: "Pigeon Post" },
  { icon: "fish", title: "The Fish Report" },
  { icon: "ladder", title: "Rent a Ladder" },
  { icon: "ghost", title: "Ghost Flatshare" },
  { icon: "radio", title: "Midnight Radio" },
  { icon: "toast", title: "Toast Club" },
  { icon: "robot", title: "Robot Barber" },
  { icon: "key", title: "Museum of Keys" },
  { icon: "cloud", title: "Cloud Spotters" },
  { icon: "banana", title: "Banana Index" },
  { icon: "lighthouse", title: "Lighthouse Swap" },
  { icon: "snail", title: "Snail Racing" },
  { icon: "umbrella", title: "Umbrella Repairs" },
  { icon: "checkers", title: "Checkers Weekly" },
  { icon: "potato", title: "Potato Facts" },
];

/** What a site of this name might be called on the web. The ending .example belongs to nobody. */
export function addressFor(name: string): string {
  const plain = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  return `${plain || "my-site"}.example`;
}
