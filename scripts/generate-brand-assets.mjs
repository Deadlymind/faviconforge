// Regenerates FaviconForge's own icons and Open Graph image.
//
//   npm run assets
//
// Everything is drawn from the logo in src/app/icon.svg. Text is converted to
// outlines with opentype.js so the result does not depend on installed fonts,
// and favicon.ico is written by the same encoder the app uses in the browser.

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";
import sharp from "sharp";
import { encodeIco, readIcoDirectory } from "../src/lib/icon/ico.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const at = (path) => `${root}/${path}`;

const EMBER = "#f2600c";
const INK = "#1d130c";
const STEEL = "#151a26";

const mark = `<path d="M8 6h14v4h-8v4h6v4h-6v8H8z" fill="${INK}"/><path d="M22 22h4v4h-4z" fill="${INK}" opacity=".55"/>`;
const logo = (rx) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="${rx}" fill="${EMBER}"/>${mark}</svg>`;
// Maskable: full-bleed background, mark scaled into the 80% safe zone.
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="${EMBER}"/><g transform="translate(16 16) scale(.7) translate(-16 -16)">${mark}</g></svg>`;

const png = (svg, size) => sharp(Buffer.from(svg), { density: 72 * (size / 32) * 4 }).resize(size, size).png().toBuffer();
const raw = (svg, size) =>
  sharp(Buffer.from(svg), { density: 72 * (size / 32) * 4 }).resize(size, size).ensureAlpha().raw().toBuffer();

async function loadFont(path) {
  const file = await readFile(at(path));
  return opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
}

async function icons() {
  await writeFile(at("public/icon-192.png"), await png(logo(7), 192));
  await writeFile(at("public/icon-512.png"), await png(logo(7), 512));
  await writeFile(at("public/icon-maskable-192.png"), await png(maskable, 192));
  await writeFile(at("public/icon-maskable-512.png"), await png(maskable, 512));
  await writeFile(at("src/app/apple-icon.png"), await png(logo(0), 180));

  const sizes = [16, 32, 48];
  const images = await Promise.all(
    sizes.map(async (size) => ({ width: size, height: size, data: new Uint8Array(await raw(logo(7), size)) })),
  );
  const ico = encodeIco(images);
  const directory = readIcoDirectory(ico);
  if (directory.map((e) => e.width).join() !== sizes.join()) throw new Error("favicon.ico directory is wrong");
  await writeFile(at("src/app/favicon.ico"), ico);
}

async function openGraph() {
  const display = await loadFont("node_modules/@fontsource/big-shoulders/files/big-shoulders-latin-900-normal.woff");
  const body = await loadFont("public/fonts/inter-latin-400-normal.woff");
  const text = (font, value, x, y, size, fill) => `<path fill="${fill}" d="${font.getPath(value, x, y, size).toPathData(1)}"/>`;

  // The logo as a real 16 x 16 pixel grid, magnified.
  const pixels = await raw(logo(7), 16);
  const cell = 25;
  const gridX = 740;
  const gridY = 115;
  let grid = "";
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const i = (y * 16 + x) * 4;
      const a = pixels[i + 3] / 255;
      if (a === 0) continue;
      grid += `<rect x="${gridX + x * cell}" y="${gridY + y * cell}" width="${cell}" height="${cell}" fill="rgb(${pixels[i]},${pixels[i + 1]},${pixels[i + 2]})" fill-opacity="${a.toFixed(3)}"/>`;
    }
  }
  let lines = "";
  for (let n = 0; n <= 16; n++) {
    lines += `<path d="M${gridX + n * cell} ${gridY}v${16 * cell}M${gridX} ${gridY + n * cell}h${16 * cell}" stroke="#ffffff" stroke-opacity=".13"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="${STEEL}"/>
<g transform="translate(72 70) scale(1.75)"><rect width="32" height="32" rx="7" fill="${EMBER}"/>${mark}</g>
${text(display, "FaviconForge", 146, 116, 52, "#ffffff")}
${text(display, "A favicon that", 70, 300, 112, "#ffffff")}
${text(display, "still reads at", 70, 404, 112, "#ffffff")}
${text(display, "16 pixels.", 70, 508, 112, "#ff8a3c")}
${text(body, "Free favicon and app icon generator. Runs in your browser.", 72, 570, 24, "#aab3c5")}
<rect x="${gridX - 14}" y="${gridY - 14}" width="${16 * cell + 28}" height="${16 * cell + 28}" rx="18" fill="#1f2636"/>
${grid}${lines}
</svg>`;
  await writeFile(at("public/og.png"), await sharp(Buffer.from(svg)).png().toBuffer());
}

await icons();
await openGraph();
console.log("Wrote favicon.ico, apple-icon.png, icon PNGs and og.png");
