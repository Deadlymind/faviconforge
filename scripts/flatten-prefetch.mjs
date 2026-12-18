// Runs after `next build`.
//
// The static export stores each route segment's prefetch data in nested
// folders (out/generator/__next.!KHNpdGUp/generator/__PAGE__.txt), but the
// browser asks for it with dots (/generator/__next.!KHNpdGUp.generator.__PAGE__.txt).
// A plain static host cannot map one to the other, so link prefetching ends in
// 404s. This copies every nested file to the dotted name the client requests.

import { copyFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../out", import.meta.url));
let copied = 0;

async function flatten(dir, prefix, routeDir) {
  for (const name of await readdir(dir)) {
    const path = join(dir, name);
    if ((await stat(path)).isDirectory()) await flatten(path, `${prefix}.${name}`, routeDir);
    else {
      await copyFile(path, join(routeDir, `${prefix}.${name}`));
      copied++;
    }
  }
}

async function walk(dir) {
  for (const name of await readdir(dir)) {
    const path = join(dir, name);
    if (!(await stat(path)).isDirectory()) continue;
    if (name.startsWith("__next.")) await flatten(path, name, dir);
    else if (name !== "_next") await walk(path);
  }
}

await walk(out);
console.log(`Flattened ${copied} prefetch file${copied === 1 ? "" : "s"} in out/`);
