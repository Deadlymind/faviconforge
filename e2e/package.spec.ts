// The finished package on a site of its own. It is put where its README says, and opened as a visitor would open it.
import { createServer } from "node:http";
import { expect, type Page, test } from "@playwright/test";
import { decodeIco } from "../src/lib/icon/ico";
import { filesIn, hexAt, keep, note, open, pixelsIn, pngSize, save } from "./app";
import { settle, sizes } from "./site";

const read = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);
const types: Record<string, string> = { html: "text/html; charset=utf-8", svg: "image/svg+xml", ico: "image/x-icon", png: "image/png", webmanifest: "application/manifest+json" };

/** A web server with these files. Everything else is a 404. */
async function serve(files: ReadonlyMap<string, Uint8Array | string>): Promise<{ port: number; close: () => void }> {
  const server = createServer((request, response) => {
    const path = decodeURI((request.url ?? "/").split("?")[0]);
    const body = files.get(path) ?? files.get(`${path}index.html`);
    response.writeHead(body === undefined ? 404 : 200, { "content-type": types[path.slice(path.lastIndexOf(".") + 1)] ?? types.html }).end(body);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("no address");
  return { port: address.port, close: () => server.close() };
}

/** What lies behind every tag and behind every icon of the manifest: its status, its kind and its real size. */
const visit = (page: Page) =>
  page.evaluate(async () => {
    const found: { what: string; address: string; says: string; status: number; type: string; size: string }[] = [];
    let start = "";
    let toolbar = "";
    const look = async (what: string, address: string, says: string): Promise<Blob> => {
      const response = await fetch(address);
      const blob = await response.blob();
      const image = new Image();
      if (response.ok && blob.type.startsWith("image/")) {
        image.src = URL.createObjectURL(blob);
        await image.decode();
      }
      found.push({ what, address: new URL(address).pathname, says, status: response.status, type: blob.type, size: image.src ? `${image.naturalWidth}x${image.naturalHeight}` : "" });
      return blob;
    };
    for (const link of document.querySelectorAll<HTMLLinkElement>("link")) {
      const blob = await look(link.rel, link.href, link.sizes.value);
      if (link.rel !== "manifest") continue;
      const manifest = JSON.parse(await blob.text()) as { icons: { src: string; sizes: string; purpose: string }[]; start_url: string; theme_color: string };
      for (const { src, sizes: says, purpose } of manifest.icons) await look(purpose, new URL(src, link.href).href, says);
      start = new URL(manifest.start_url, link.href).pathname;
      toolbar = manifest.theme_color;
    }
    return { found, start, toolbar: [toolbar, document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content] };
  });

test("the ZIP works on a real site, wherever its README puts it", async ({ page, browser }) => {
  test.setTimeout(90_000);
  await page.setViewportSize(sizes.desktop);
  await open(page, "/generator/");
  await page.getByRole("button", { name: "Lagoon" }).click();
  await page.getByRole("tab", { name: "Site", exact: true }).click();
  const all: Record<string, unknown> = {};
  for (const [name, folder, start] of [["root", "/", "/"], ["folder", "assets/icons", "shop"]] as const) {
    await page.getByRole("textbox", { name: "Folder the icons are served from" }).fill(folder);
    await page.getByRole("textbox", { name: "Start page of the installed site" }).fill(start);
    const download = await save(page, () => page.getByRole("button", { name: "Download ZIP" }).click());
    keep(`${name}.zip`, await download.path());
    const zip = await filesIn(download);
    const readme = read(zip["README.txt"]);
    note(`${name}-readme.txt`, readme);
    // Step 1 of the README, word for word.
    const step = readme.split("\n").find((line) => line.startsWith("1. ")) ?? "";
    const place = step.includes("to the root of your site") ? "/" : (/to this place: (\S+)$/.exec(step)?.[1] ?? "?");
    expect(place).toBe(name === "root" ? "/" : "/assets/icons/");
    const files = new Map<string, Uint8Array | string>(Object.entries(zip).map(([file, bytes]) => [`${place}${file}`, bytes]));
    const html = `<!doctype html><html lang="en"><head><title>Ducks</title>\n${read(zip["head.html"])}</head><body><h1>Ducks</h1></body></html>`;
    // The tags are the same on every page, however deep it lies.
    for (const address of ["/index.html", "/shop/index.html", "/shop/ducks/index.html"]) files.set(address, html);
    const site = await serve(files);
    const context = await browser.newContext();
    const visitor = await context.newPage();
    const faults: string[] = [];
    visitor.on("pageerror", (error) => faults.push(error.message));
    visitor.on("response", (response) => response.status() >= 400 && faults.push(`${response.status()} ${response.url()}`));
    for (const address of ["/", "/shop/ducks/"]) {
      await visitor.goto(`http://127.0.0.1:${site.port}${address}`);
      const { found, start: begins, toolbar } = await visit(visitor);
      all[`${name} ${address}`] = found;
      expect(found.map(({ address: at }) => at)).toEqual(["favicon.ico", "favicon.svg", "favicon-32x32.png", "favicon-16x16.png", "apple-touch-icon.png", "site.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-192.png", "icon-maskable-512.png"].map((file) => place + file));
      expect(found.filter(({ status }) => status !== 200)).toEqual([]);
      for (const { address: at, says, size } of found) if (/^\d+x\d+$/.test(says) && !at.endsWith(".ico")) expect(size, at).toBe(says);
      expect(found.find(({ what }) => what === "apple-touch-icon")?.size).toBe("180x180");
      // The start page is really there, and the toolbar has the colour of the icon.
      expect(files.has(`${begins}/index.html`) || files.has(`${begins}index.html`), begins).toBe(true);
      expect(toolbar).toEqual(["#0a6c80", "#0a6c80"]);
    }
    // The browser reads the manifest as well, and has nothing to say against it.
    const inside = await context.newCDPSession(visitor);
    const manifest = await inside.send("Page.getAppManifest");
    all[`${name} manifest`] = { url: manifest.url, errors: manifest.errors, installing: await inside.send("Page.getInstallabilityErrors").catch(String) };
    expect(manifest.url).toBe(`http://127.0.0.1:${site.port}${place}site.webmanifest`);
    expect(manifest.errors).toEqual([]);
    expect(faults).toEqual([]);
    // Every picture has the size of its name, and the old file has all three.
    expect(Object.entries(zip).flatMap(([file, bytes]) => (/^[^/]*?(\d+)(x\d+)?\.png$/.test(file) && pngSize(bytes)[0] !== Number(/(\d+)(x\d+)?\.png$/.exec(file)?.[1]) ? [file] : []))).toEqual([]);
    expect(decodeIco(zip["favicon.ico"]).map(({ width, height, bits }) => [width, height, bits])).toEqual([[16, 16, 32], [32, 32, 32], [48, 48, 32]]);
    await context.close();
    site.close();
  }
  note("site.json", all);
});

test("test sites get their badge from the script in the tags, and the live site does not", async ({ page, browser }) => {
  await page.setViewportSize(sizes.desktop);
  await open(page, "/generator/");
  await page.locator("summary", { hasText: "Test sites" }).click();
  await page.getByRole("switch", { name: "Put a badge on the icons of test sites" }).click();
  const download = await save(page, () => page.getByRole("button", { name: "Download ZIP" }).click());
  keep("badges.zip", await download.path());
  const zip = await filesIn(download);
  const files = new Map<string, Uint8Array | string>(Object.entries(zip).map(([file, bytes]) => [`/${file}`, bytes]));
  // A script of the page has a name of its own that the script in the tags uses as well.
  files.set("/index.html", `<!doctype html><html><head>${read(zip["head.html"])}<script>const folder = "mine"; const file = 1; document.title = folder;</script></head></html>`);
  const site = await serve(files);
  const context = await browser.newContext();
  const visitor = await context.newPage();
  const faults: string[] = [];
  visitor.on("pageerror", (error) => faults.push(error.message));
  const plain = ["favicon.ico", "favicon.svg", "favicon-32x32.png", "favicon-16x16.png", "apple-touch-icon.png"];
  for (const [host, set] of [["www.localhost", ""], ["staging.localhost", "staging/"], ["127.0.0.1", "local/"], ["localhost", "local/"]]) {
    await visitor.goto(`http://${host}:${site.port}/`);
    await expect(visitor).toHaveTitle("mine");
    const { found } = await visit(visitor);
    expect(found.slice(0, 5).map(({ address }) => address), host).toEqual(plain.map((file) => `/${set}${file}`));
    expect(found.filter(({ status }) => status !== 200)).toEqual([]);
  }
  expect(faults).toEqual([]);
  // Three sets that nobody can mix up, in the picture and in the drawing.
  const corners = await Promise.all(["", "staging/", "local/"].map(async (set) => hexAt(await pixelsIn(page, zip[`${set}favicon-32x32.png`]), 32, 28, 28)));
  expect(new Set(corners).size).toBe(3);
  await context.close();
  site.close();
});

test("the ZIP for Next.js has every file where Next.js looks for it", async ({ page }) => {
  await page.setViewportSize(sizes.desktop);
  await open(page, "/generator/");
  await page.getByRole("button", { name: "Moss" }).click();
  await page.getByRole("tab", { name: "Site", exact: true }).click();
  await page.getByRole("textbox", { name: "Site name" }).last().fill('Ducks & "Drakes"');
  await page.getByRole("textbox", { name: "Start page of the installed site" }).fill("?from=home");
  await settle(page, 300);
  await page.screenshot({ path: "e2e/.shots/desk-site.jpg", type: "jpeg", quality: 82 });
  await page.getByRole("button", { name: "Other packages" }).first().click();
  const download = await save(page, () => page.getByRole("button", { name: "ZIP for Next.js" }).first().click());
  keep("next.zip", await download.path());
  const zip = await filesIn(download);
  expect(Object.keys(zip).sort()).toEqual(
    ["README.txt", "app/apple-icon.png", "app/favicon.ico", "app/icon.svg", "app/manifest.ts", "design/faviconforge.json", "public/icon-192.png", "public/icon-512.png", "public/icon-maskable-192.png", "public/icon-maskable-512.png"].sort(),
  );
  const manifest = read(zip["app/manifest.ts"]);
  for (const [, file, size] of manifest.matchAll(/src: "\/([^"]+)", sizes: "(\d+)x\d+"/g)) expect(pngSize(zip[`public/${file}`]), file).toEqual([Number(size), Number(size)]);
  expect(manifest).toContain('name: "Ducks & \\"Drakes\\""');
  expect(manifest).toContain('start_url: "/?from=home"');
  expect(manifest).toContain('theme_color: "#2c7a3a"');
  expect(read(zip["README.txt"])).toContain('themeColor: "#2c7a3a"');
});
