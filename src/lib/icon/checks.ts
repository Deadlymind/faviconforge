// What is right and what is not in the finished files. It opens the files that were built and looks:
// nothing here is said because it was planned.
import { decodeIco, readPngHead } from "./ico";
import { MASKABLE_SAFE_RADIUS } from "./layout";
import { letterOutline, renderIcon, canvasImageData } from "./render";
import type { IconPackage } from "./package";
import type { Sheet } from "./sheet";
import { FILES, siteName } from "./snippets";
import type { Work } from "./types";

export interface Check {
  id: string;
  state: "good" | "warn" | "tip";
  text: string;
  detail?: string;
  values?: Record<string, string | number>;
}

/** The farthest pixel of the mark from the middle of a maskable icon, as a share of its width. */
function reachOf(sheet: Sheet): number {
  const size = 96;
  const { look, assets } = sheet;
  const data = canvasImageData(renderIcon(size, sheet.layout("maskable", size), look.design, assets, { contentOnly: true })).data;
  let far = 0;
  for (let cell = 0; cell < size * size; cell++) {
    if (data[cell * 4 + 3] < 40) continue;
    far = Math.max(far, Math.hypot((cell % size) + 0.5 - size / 2, Math.floor(cell / size) + 0.5 - size / 2) / size);
  }
  return far;
}

const isOpaque = (data: ArrayLike<number>): boolean => {
  for (let at = 3; at < data.length; at += 4) if (data[at] < 255) return false;
  return true;
};

export function checkPackage(pkg: IconPackage, work: Work, sheet: Sheet, fontFailed: boolean): Check[] {
  const { design, app } = work;
  const file = (name: string) => pkg.files.find((entry) => entry.path === name);
  const checks: Check[] = [];

  const ico = file(FILES.ico);
  const inside = ico ? decodeIco(ico.bytes) : [];
  const sizes = inside.filter((entry) => entry.pixels && entry.bits === 32).map((entry) => entry.width);
  checks.push(
    [16, 32, 48].every((size) => sizes.includes(size))
      ? { id: "ico", state: "good", text: "favicon.ico holds 16, 32 and 48 px in full colour" }
      : { id: "ico", state: "warn", text: "favicon.ico is incomplete", detail: "One of the sizes 16, 32 and 48 px is missing. Reload the page and try again." },
  );

  const wrong = pkg.files.filter(({ mime, sizes: [size], bytes }) => mime === "image/png" && (readPngHead(bytes)?.width !== size || readPngHead(bytes)?.height !== size));
  if (wrong.length) checks.push({ id: "png", state: "warn", text: "Not every PNG has the size in its name", detail: "This browser made pictures of another size: {names}", values: { names: wrong.map(({ name }) => name).join(", ") } });

  checks.push(
    isOpaque(sheet.data("apple", 180))
      ? { id: "apple", state: "good", text: "The iPhone icon has no see-through corners" }
      : { id: "apple", state: "warn", text: "The iPhone icon has see-through pixels", detail: "iOS fills them with black." },
  );
  checks.push(
    reachOf(sheet) <= MASKABLE_SAFE_RADIUS + 0.006
      ? { id: "maskable", state: "good", text: "The mark stays inside the safe zone on Android" }
      : { id: "maskable", state: "warn", text: "The mark leaves the safe zone on Android", detail: "Round launchers may cut off a corner. Make the mark a little smaller." },
  );
  if (design.bgMode === "transparent") checks.push({ id: "ground", state: "tip", text: "Phones get a white background", detail: "Home screen icons cannot be see-through, so the iPhone and Android versions are filled with white. Choose a background colour if you want another one." });

  const image = design.source === "image" ? sheet.assets.image : null;
  if (image && !image.isSvg) {
    const side = Math.max(image.width, image.height);
    const needed = Math.round((Math.min(100, design.scale) / 100) * 512);
    if (side < needed) checks.push({ id: "enlarged", state: "warn", text: "The picture is enlarged for the big icons", detail: "It is {width} × {height} px, and the 512 px icon needs {needed}. Use a larger one, or an SVG.", values: { width: image.width, height: image.height, needed } });
  }
  if (image?.outside) checks.push({ id: "outside", state: "warn", text: "The SVG points to files on another site", detail: "Browsers do not load those in an icon. Put them into the SVG itself." });
  if (image?.liveText) checks.push({ id: "text", state: "warn", text: "The SVG contains live text", detail: "It is drawn with the fonts of the device that shows it. Turn the text into outlines in your drawing program." });

  const svg = file(FILES.svg);
  if (svg && svg.bytes.length > 60_000) checks.push({ id: "heavy", state: "tip", text: "favicon.svg is large", detail: "Every visitor loads it. Clean it up, or leave favicon.svg out: the PNG files are small." });
  if (svg && design.source === "emoji") checks.push({ id: "emoji", state: "tip", text: "favicon.svg shows the emoji of each device", detail: "The PNG and ICO files hold the picture you see here. The SVG is drawn with the emoji font of the visitor." });

  const letters = design.source === "text" && design.text.trim();
  if (letters && fontFailed) checks.push({ id: "font", state: "warn", text: "The font did not load", detail: "The letters are drawn with a font of this device. Check the connection and pick the font again." });
  else if (letters && !letterOutline(sheet.layout("app", 512), design, sheet.assets)) checks.push({ id: "font", state: "tip", text: "These letters are not in the font", detail: "They are drawn with a font of this device. In favicon.svg every visitor sees a font of their own." });

  if (!app.name.trim()) checks.push({ id: "name", state: "tip", text: "Your site has no name yet", detail: "Phones show the name under the icon. Until you type one, it is “{name}”.", values: { name: siteName(app) } });
  // What needs attention comes first.
  const order = { warn: 0, tip: 1, good: 2 };
  return checks.sort((a, b) => order[a.state] - order[b.state]);
}
