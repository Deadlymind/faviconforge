// The journeys of FaviconForge in a real browser.
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { expect, type Page, test } from "@playwright/test";
import { zipSync } from "fflate";
import { decodeIco, encodeIco } from "../src/lib/icon/ico";
import { oldIcon } from "../src/lib/icon/sample";
import { boardColours, choose, drawLine, filesIn, hexAt, keep, misplaced, note, open, photo, pictureFile, pictures, pixelsIn, pngSize, save, stretch, svgAt } from "./app";
import { nameOf, overflow, settle, sizes, watch } from "./site";

const shot = { type: "jpeg", quality: 82 } as const;
const read = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);
const part = (page: Page, title: string) => page.locator("summary", { hasText: title }).click();
const downloadZip = (page: Page) => save(page, () => page.getByRole("button", { name: "Download ZIP" }).click());
const more = async (page: Page, entry: string) => {
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: entry }).click();
};
const cell = (x: number, y: number): number => y * 16 + x;
const checksOf = (page: Page) => page.getByRole("list", { name: "Checks of the package" });
const undoIn = (page: Page) => page.locator("[data-kit]").getByRole("button", { name: "Undo" });

test.describe("home", () => {
  test("is delivered with what the engine draws", async ({ page, browser }) => {
    const bare = await browser.newContext({ javaScriptEnabled: false });
    const quiet = await bare.newPage();
    await quiet.goto("/");
    const delivered = await quiet.locator(".board-cells i").evaluateAll((cells) => cells.map((one) => (one as HTMLElement).style.background));
    const promised = await quiet.locator(".tree-files li").evaluateAll((rows) => rows.map((row) => [row.querySelector(".pixel")?.textContent ?? "", row.querySelector(".tree-size")?.textContent ?? ""]));
    await quiet.goto("/generator/");
    const verdict = await quiet.locator(".check").innerText();
    const places = (one: Page) => one.locator(".file-group li").evaluateAll((rows) => rows.map((row) => Math.round(row.getBoundingClientRect().top)));
    const early = await places(quiet);
    await bare.close();

    await open(page, "/");
    const zip = await filesIn(await downloadZip(page));
    const cells = await boardColours(page);
    note("first.json", { cells, sizes: Object.fromEntries(Object.entries(zip).map(([name, bytes]) => [name, bytes.length])), svg: read(zip["favicon.svg"]), head: read(zip["head.html"]) });
    const rgb = (colour: string) => (colour.startsWith("#") ? (colour.slice(1).match(/../g) ?? []).map((two) => Number.parseInt(two, 16)) : (colour.match(/[\d.]+/g) ?? [0, 0, 0, 0]).map((value, index) => Number(value) * (index === 3 ? 255 : 1)));
    const far = cells.filter((colour, index) => {
      const [r, g, b, a = 255] = rgb(colour === "transparent" ? "#00000000" : colour);
      const [r2, g2, b2, a2 = 255] = rgb(delivered[index] === "transparent" ? "#00000000" : delivered[index]);
      return Math.abs(a - a2) > 12 || (a > 40 && Math.abs(r - r2) + Math.abs(g - g2) + Math.abs(b - b2) > 30);
    });
    expect(far).toEqual([]);
    // All four corners are round in the same way, also in the file.
    const tab = await pixelsIn(page, zip["favicon-16x16.png"]);
    const share = (x: number, y: number) => tab[cell(x, y) * 4 + 3];
    for (const [x, y] of [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]]) expect([share(15 - x, y), share(x, 15 - y), share(15 - x, 15 - y), share(y, x)], `${x},${y}`).toEqual(Array(4).fill(share(x, y)));
    expect([share(0, 0), share(1, 0), share(2, 0), share(3, 0)]).toEqual([0, 86, 213, 255]);
    // The sizes in the list are those of the files. Another version of the browser may pack a little differently.
    expect(promised.map(([name]) => name)).toEqual(Object.keys(zip).filter((name) => !/^(design\/|README)/.test(name)));
    for (const [name, size] of promised) {
      const [number, unit] = size.split(/\s/);
      const bytes = Number(number.replace(",", "")) * (unit === "KB" ? 1000 : 1);
      expect(Math.abs(bytes - zip[name].length) / zip[name].length, `${name}: ${size}, is ${zip[name].length} bytes`).toBeLessThan(0.08);
    }
    await open(page, "/generator/");
    await expect(checksOf(page).getByRole("listitem")).not.toHaveCount(0);
    expect(await page.locator(".check").innerText()).toBe(verdict);
    // The list of files stays where it was while they were made.
    const moved = (await places(page)).map((top, index) => Math.abs(top - early[index]));
    expect(moved).toHaveLength(12);
    expect(Math.max(...moved)).toBeLessThan(16);
  });

  test("the icon survives a reload, and one button on the privacy page forgets everything", async ({ page }) => {
    await open(page, "/");
    const field = page.getByRole("textbox", { name: "Letters or an emoji" });
    await field.fill("Kite");
    await expect(field).toHaveValue("Kit");
    await expect(page.getByText("Three letters are the most here.")).toBeVisible();
    await drawLine(page, 16, [8, 0]);
    await expect(page.getByText("1 pixel painted by you")).toBeVisible();
    // A letter without room changes nothing, so it takes nothing away.
    await field.fill("Kits");
    await expect(page.getByText("Three letters are the most here.")).toBeVisible();
    await expect(field).toHaveValue("Kit");
    await page.reload();
    await expect(field).toHaveValue("Kit");
    await expect(page.getByText("1 pixel painted by you")).toBeVisible();
    // Another letter takes the painted pixel away, and says so.
    await field.fill("S");
    await expect(page.getByText("Removed 1 painted pixel")).toBeVisible();
    await undoIn(page).click();
    await expect(field).toHaveValue("Kit");
    await expect(page.getByText("1 pixel painted by you")).toBeVisible();

    await page.getByRole("link", { name: "Privacy" }).first().click();
    await expect(page.getByText("The icon you made on the home page")).toBeVisible();
    const forget = page.getByRole("button", { name: "Delete the saved work" });
    await forget.click();
    await expect(page.getByText("There is no work in this browser.")).toBeVisible();
    await undoIn(page).click();
    await expect(page.getByText("The icon you made on the home page")).toBeVisible();
    await forget.click();
    await expect(page.getByText("There is no work in this browser.")).toBeVisible();
    await page.getByRole("link", { name: "FaviconForge" }).first().click();
    await settle(page, 600);
    await expect(field).toHaveValue("F");
    await page.reload();
    await settle(page, 600);
    await expect(field).toHaveValue("F");
  });

  test("leads to the one answer that helps with the files", async ({ page }) => {
    await open(page, "/");
    await page.getByRole("link", { name: "How do I add the icons to my site?" }).click();
    await expect(page.getByText("Copy the files to the root folder of your site")).toBeVisible();
    await expect(page.getByText("A 16 pixel icon has 256 pixels in total.")).toBeHidden();
    await page.reload();
    await expect(page.getByText("Copy the files to the root folder of your site")).toBeInViewport();
  });

  test("a typed letter changes the icon everywhere, and the browser tab wears it", async ({ page }) => {
    await open(page, "/");
    const before = await boardColours(page);
    const field = page.getByRole("textbox", { name: "Letters or an emoji" });
    await field.click();
    await page.keyboard.type("K");
    await expect(field).toHaveValue("K");
    await expect.poll(async () => (await boardColours(page)).join()).not.toBe(before.join());
    const link = page.locator('head link[rel="icon"]');
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute("href", /^data:image\/png/);
    const cells = await boardColours(page);
    // The picture in the tab has the pixels of the board.
    const address = (await link.getAttribute("href")) ?? "";
    const worn = await pixelsIn(page, new Uint8Array(Buffer.from(address.slice(address.indexOf(",") + 1), "base64")));
    const solid = cells.flatMap((colour, index) => (colour.length === 7 ? [index] : []));
    expect(solid.length).toBeGreaterThan(200);
    expect(solid.map((index) => hexAt(worn, 32, (index % 16) * 2 + 1, Math.floor(index / 16) * 2 + 1))).toEqual(solid.map((index) => cells[index]));
    await page.screenshot({ path: `${pictures}/home-typed.jpg`, ...shot });
  });

  test("pixels flip by mouse and by keyboard, and undo takes them back", async ({ page }) => {
    await open(page, "/");
    const before = await boardColours(page);
    await drawLine(page, 16, [1, 14], [6, 14]);
    await expect.poll(async () => (await boardColours(page)).slice(cell(1, 14), cell(7, 14))).toEqual(Array(6).fill("#ffffff"));
    await expect(page.getByText("6 pixels painted by you")).toBeVisible();
    await page.locator(".board-cells").focus();
    await page.keyboard.press("Home");
    await page.keyboard.press("Space");
    await expect(page.getByText("7 pixels painted by you")).toBeVisible();
    await page.screenshot({ path: `${pictures}/home-painted.jpg`, ...shot });
    await page.getByRole("button", { name: "Undo", exact: true }).first().click();
    await page.keyboard.press("Control+z");
    await expect.poll(async () => (await boardColours(page)).join()).toBe(before.join());
  });

  test("the icon comes along into the generator, and is still there on the way back", async ({ page }) => {
    await open(page, "/");
    await page.getByRole("textbox", { name: "Letters or an emoji" }).fill("K");
    await page.getByRole("button", { name: "Lagoon" }).click();
    await drawLine(page, 16, [8, 0]);
    await expect(page.getByText("1 pixel painted by you")).toBeVisible();
    const made = await boardColours(page);
    await page.getByRole("link", { name: "Generator", exact: true }).first().click();
    await expect(page.getByRole("textbox", { name: "Text", exact: true })).toHaveValue("K");
    await expect.poll(async () => (await boardColours(page)).join()).toBe(made.join());
    // What is changed in the generator is not overwritten by the older icon of the home page.
    await page.getByRole("textbox", { name: "Site name" }).first().fill("Soup of the Day");
    await page.getByRole("button", { name: "Moss" }).click();
    await page.getByRole("link", { name: "FaviconForge" }).first().click();
    await expect(page.getByRole("textbox", { name: "Letters or an emoji" })).toHaveValue("K");
    await page.getByRole("link", { name: "Open in the generator" }).click();
    await expect(page.getByRole("button", { name: "Moss" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("textbox", { name: "Site name" }).first()).toHaveValue("Soup of the Day");
  });
});

test.describe("generator", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(sizes.desktop);
  });

  test("edit, undo, redo, export, reload, open the ZIP again", async ({ page }) => {
    await open(page, "/generator/");
    const start = await boardColours(page);
    // The colours it has already are no change, so there is nothing to undo.
    await page.getByRole("button", { name: "Ember" }).click();
    await expect(page.getByRole("button", { name: "Undo", exact: true })).toBeDisabled();
    await page.getByRole("textbox", { name: "Text", exact: true }).fill("K");
    await page.getByRole("textbox", { name: "Background colour Hex value" }).fill("#0a6c80");
    await expect.poll(async () => (await boardColours(page))[cell(8, 1)]).toBe("#0a6c80");
    await drawLine(page, 16, [1, 14], [6, 14]);
    await expect(page.getByText("6 pixels painted by you")).toBeVisible();
    await page.keyboard.press("e");
    await drawLine(page, 16, [8, 1]);
    await expect(page.getByText("7 pixels painted by you")).toBeVisible();
    const painted = await boardColours(page);
    expect(painted[cell(8, 1)]).toBe("transparent");

    // Two steps back, two steps forward.
    await page.keyboard.press("Control+z");
    await expect(page.getByText("6 pixels painted by you")).toBeVisible();
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(page.getByText("Makes pixels see-through.")).toBeVisible();
    await page.getByRole("button", { name: "Redo", exact: true }).click();
    await page.keyboard.press("Control+Shift+z");
    await expect.poll(async () => (await boardColours(page)).join()).toBe(painted.join());

    // What is in the files is what is on the screen.
    await page.getByRole("textbox", { name: "Site name" }).first().fill("Soup of the Day");
    const download = await save(page, () => page.keyboard.press("Control+s"));
    expect(download.suggestedFilename()).toBe("favicons.zip");
    const zip = await filesIn(download);
    const small = await pixelsIn(page, zip["favicon-16x16.png"]);
    expect([1, 6].map((x) => hexAt(small, 16, x, 14))).toEqual(["#ffffff", "#ffffff"]);
    expect(hexAt(small, 16, 8, 1)).toBe("transparent");
    const inIco = decodeIco(zip["favicon.ico"]);
    expect(inIco.map(({ width }) => width)).toEqual([16, 32, 48]);
    expect(Array.from(inIco[0].pixels ?? [])).toEqual(small);
    expect(hexAt(inIco[1].pixels ?? [], 32, 3, 29)).toBe("#0a6c80");
    expect(["apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png"].map((name) => pngSize(zip[name])[0])).toEqual([180, 192, 512, 512]);
    expect(JSON.parse(read(zip["site.webmanifest"]))).toMatchObject({ name: "Soup of the Day" });
    expect(read(zip["head.html"])).toContain('<link rel="icon" href="/favicon.svg" type="image/svg+xml">');

    // Reloaded right after typing.
    await page.getByRole("textbox", { name: "Site name" }).first().fill("Soup of the Week");
    await page.reload();
    await expect(page.getByRole("textbox", { name: "Site name" }).first()).toHaveValue("Soup of the Week");
    await expect(page.getByRole("textbox", { name: "Text", exact: true })).toHaveValue("K");
    await expect.poll(async () => (await boardColours(page)).join()).toBe(painted.join());

    // Started over, and still so after another reload.
    await more(page, "Start over");
    await expect.poll(async () => (await boardColours(page)).join()).toBe(start.join());
    await expect(page.getByText("Kept in this browser")).toBeVisible();
    await page.reload();
    await settle(page, 600);
    await expect(page.getByRole("textbox", { name: "Text", exact: true })).toHaveValue("F");
    expect(await boardColours(page)).toEqual(start);

    // The ZIP brings all of it back.
    await choose(page, () => more(page, "Open a picture or a ZIP"), { name: "favicons.zip", mimeType: "application/zip", buffer: readFileSync(await download.path()) });
    await expect(page.getByRole("textbox", { name: "Site name" }).first()).toHaveValue("Soup of the Day");
    await expect.poll(async () => (await boardColours(page)).join()).toBe(painted.join());
  });

  test("a ZIP that was made here opens its design from every page", async ({ page }) => {
    await open(page, "/generator/");
    await page.getByRole("textbox", { name: "Text", exact: true }).fill("Z");
    await page.getByRole("button", { name: "Moss" }).click();
    await drawLine(page, 16, [2, 1], [5, 1]);
    await expect(page.getByText("4 pixels painted by you")).toBeVisible();
    const made = await boardColours(page);
    const download = await downloadZip(page);
    const zip = readFileSync(await download.path());
    // Packed once more, one folder deeper, as it happens when somebody sends it on.
    const deeper = Buffer.from(zipSync(Object.fromEntries(Object.entries(await filesIn(download)).map(([name, bytes]) => [`favicons/${name}`, bytes]))));
    const isBack = async () => {
      await expect(page.getByRole("textbox", { name: "Text", exact: true })).toHaveValue("Z");
      await expect.poll(async () => (await boardColours(page)).join()).toBe(made.join());
      await more(page, "Start over");
      await expect(page.getByRole("textbox", { name: "Text", exact: true })).toHaveValue("F");
    };
    await more(page, "Start over");
    await page.getByRole("link", { name: "FaviconForge" }).first().click();
    await choose(page, () => page.getByRole("button", { name: "Use a picture" }).click(), { name: "favicons.zip", mimeType: "application/zip", buffer: zip });
    await expect(page.getByText("Opened the design in favicons.zip")).toBeVisible();
    await isBack();
    await page.getByRole("link", { name: "Inspector", exact: true }).first().click();
    await choose(page, () => page.getByRole("button", { name: "Choose a file" }).click(), { name: "from-a-friend.zip", mimeType: "application/zip", buffer: deeper });
    await expect(page.getByRole("heading", { name: "Every size is there" })).toBeVisible();
    await page.getByRole("button", { name: "Go on in the generator" }).click();
    await isBack();
  });

  test("a single file is as new as the screen, and a double click is one download", async ({ page }) => {
    await open(page, "/generator/");
    await expect(checksOf(page).getByRole("listitem")).not.toHaveCount(0);
    const saved: string[] = [];
    page.on("download", (download) => saved.push(download.suggestedFilename()));
    await page.getByRole("button", { name: "Moss" }).click();
    const small = await save(page, () => page.getByRole("button", { name: "Download favicon-16x16.png" }).click());
    expect(hexAt(await pixelsIn(page, new Uint8Array(readFileSync(await small.path()))), 16, 8, 1)).toBe("#2c7a3a");
    await page.getByRole("button", { name: "Download ZIP" }).dblclick();
    await settle(page, 1200);
    expect(saved).toEqual(["favicon-16x16.png", "favicons.zip"]);
  });

  test("a drawing with rules of its own recolours nothing but itself", async ({ page, browser }) => {
    await open(page, "/generator/");
    const green = "#00a040";
    // Drawing programs write down who drew it, and where.
    const program = "http://www.inkscape.org/namespaces/inkscape";
    const drawing = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="${program}" viewBox="0 0 100 100" inkscape:export-filename="C:/Users/otter/secret.png"><!-- by Otter --><metadata>Otter</metadata><inkscape:page title="otter"/><style>path,rect,circle{fill:${green}}</style><path inkscape:label="otter" d="M25 25h50v50H25z"/></svg>`;
    await choose(page, () => more(page, "Open a picture or a ZIP"), { name: "rules.svg", mimeType: "image/svg+xml", buffer: Buffer.from(drawing) });
    await expect(page.getByText("rules.svg")).toBeVisible();
    await page.getByRole("button", { name: "Ink" }).click();
    await part(page, "Test sites");
    await page.getByRole("switch", { name: "Put a badge on the icons of test sites" }).click();
    await drawLine(page, 16, [2, 2], [4, 2]);
    await expect(page.getByText("3 pixels painted by you")).toBeVisible();
    const zip = await filesIn(await downloadZip(page));
    const context = await browser.newContext({ viewport: { width: 700, height: 600 } });
    const stage = await context.newPage();
    const plain = await svgAt(stage, read(zip["favicon.svg"]), "light", 512);
    expect([hexAt(plain, 512, 256, 256), hexAt(plain, 512, 256, 40)]).toEqual([green, "#1a2130"]);
    expect(read(zip["favicon.svg"])).not.toMatch(/otter|inkscape/i);
    const small = await svgAt(stage, read(zip["favicon.svg"]), "light", 16);
    const png = await pixelsIn(page, zip["favicon-16x16.png"]);
    expect([3, 8].map((at) => hexAt(small, 16, at, at === 3 ? 2 : 8))).toEqual([hexAt(png, 16, 3, 2), green]);
    // The badge of a test site keeps its colour too.
    const staging = await svgAt(stage, read(zip["staging/favicon.svg"]), "light", 512);
    const marked = hexAt(staging, 512, 506, 506);
    expect(marked).toBe(hexAt(await pixelsIn(page, zip["staging/favicon-16x16.png"]), 16, 15, 15));
    expect(marked).not.toBe(green);
    await context.close();
  });

  test("painted pixels that go with their letter can be brought back", async ({ page }) => {
    await open(page, "/generator/");
    await drawLine(page, 16, [2, 13], [4, 13]);
    await expect(page.getByText("3 pixels painted by you")).toBeVisible();
    await page.getByRole("textbox", { name: "Text", exact: true }).fill("P");
    await expect(page.getByText("Removed 3 painted pixels")).toBeVisible();
    await undoIn(page).click();
    await expect(page.getByRole("textbox", { name: "Text", exact: true })).toHaveValue("F");
    await expect(page.getByText("3 pixels painted by you")).toBeVisible();
  });

  test("favicon.svg looks like the pixels at 16, and has its dark colours at every size", async ({ page, browser }) => {
    await open(page, "/generator/");
    await part(page, "Dark version");
    await page.getByRole("switch", { name: "Other colours in dark themes" }).click();
    await page.getByRole("textbox", { name: "Background colour Hex value" }).last().fill("#101820");
    await page.getByRole("textbox", { name: "Letter colour Hex value" }).last().fill("#ffd23f");
    await settle(page, 400);
    await page.screenshot({ path: `${pictures}/desk-dark-version.jpg`, ...shot });
    await page.getByRole("tab", { name: "16 px" }).click();
    await drawLine(page, 16, [1, 14], [3, 14]);
    await expect(page.getByText("3 pixels painted by you")).toBeVisible();
    const download = await downloadZip(page);
    keep("dark.zip", await download.path());
    const zip = await filesIn(download);
    const svg = read(zip["favicon.svg"]);
    expect(svg).toContain("prefers-color-scheme:dark");
    const small = await pixelsIn(page, zip["favicon-16x16.png"]);

    const context = await browser.newContext({ viewport: { width: 700, height: 600 } });
    const stage = await context.newPage();
    const look = (scheme: "light" | "dark", size: number) => svgAt(stage, svg, scheme, size);
    // Every full pixel of the PNG is there in the drawing too, the painted ones as well.
    const light = await look("light", 16);
    const wrong: string[] = [];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const at = (y * 16 + x) * 4;
        if (small[at + 3] === 255 && [0, 1, 2].some((channel) => Math.abs(small[at + channel] - light[at + channel]) > 40)) wrong.push(`${x},${y}: ${hexAt(small, 16, x, y)} is ${hexAt(light, 16, x, y)}`);
      }
    }
    expect(wrong).toEqual([]);
    expect(hexAt(light, 16, 2, 14)).toBe("#ffffff");
    const dark = await look("dark", 512);
    expect(hexAt(dark, 512, 256, 40)).toBe("#101820");
    expect(hexAt(dark, 512, 170, 256)).toBe("#ffd23f");
    expect(hexAt(await look("light", 512), 512, 256, 40)).toBe("#e8481c");
    const small16 = await look("dark", 16);
    expect(hexAt(small16, 16, 8, 1)).toBe("#101820");
    // Three pixels in the colour of the letter: they have its dark colour in the dark version.
    expect([1, 2, 3].map((x) => hexAt(small16, 16, x, 14))).toEqual(["#ffd23f", "#ffd23f", "#ffd23f"]);
    // A browser that has never heard of this question goes on with the light colours, all of them.
    const unknown = svg.replaceAll("prefers-color-scheme", "asks-nobody-knows");
    for (const size of [16, 512]) expect(await svgAt(stage, unknown, "dark", size), `${size} px`).toEqual(await look("light", size));
    await context.close();
  });

  test("test sites get sets of their own, with a badge", async ({ page }) => {
    await open(page, "/generator/");
    await part(page, "Test sites");
    await page.getByRole("switch", { name: "Put a badge on the icons of test sites" }).click();
    await page.getByRole("tab", { name: "Code", exact: true }).click();
    await expect(page.getByRole("region", { name: "Code" })).toContainText("staging");
    await page.locator(".desk-design").evaluate((panel) => panel.scrollTo({ top: panel.scrollHeight }));
    await settle(page, 400);
    await page.screenshot({ path: `${pictures}/desk-sites.jpg`, ...shot });
    const zip = await filesIn(await downloadZip(page));
    expect(Object.keys(zip).filter((name) => name.startsWith("staging/"))).toHaveLength(10);
    expect(Object.keys(zip).filter((name) => name.startsWith("local/"))).toHaveLength(10);
    expect(read(zip["head.html"])).toContain("location.hostname");
    expect(read(zip["README.txt"])).toContain("The folders staging/ and local/ hold the same icons with a badge");
    const [plain, staging, local] = await Promise.all(["", "staging/", "local/"].map((folder) => pixelsIn(page, zip[`${folder}favicon-16x16.png`])));
    const corner = (pixels: number[]) => hexAt(pixels, 16, 14, 14);
    expect(new Set([corner(plain), corner(staging), corner(local)]).size).toBe(3);
    // Everything but the badge is the same.
    expect(hexAt(staging, 16, 5, 5)).toBe(hexAt(plain, 16, 5, 5));
  });

  test("a sample picture, then its pixels for every size", async ({ page }) => {
    await open(page, "/generator/");
    await more(page, "Try a sample picture");
    await expect(page.getByText("sample-bolt.svg")).toBeVisible();
    await page.getByRole("tab", { name: "16 px" }).click();
    await drawLine(page, 16, [2, 2]);
    // A hand that clicks twice makes one step of it.
    await page.getByRole("button", { name: "Use these pixels for every size" }).dblclick();
    await expect(page.getByText("pixels-16.svg")).toBeVisible();
    const cells = await boardColours(page);
    const zip = await filesIn(await downloadZip(page));
    const large = await pixelsIn(page, zip["icon-512.png"]);
    // Sixteen times as large, and every square is where it was. The round corners are drawn finer.
    const wrong = cells.flatMap((colour, index) => {
      const [x, y] = [index % 16, Math.floor(index / 16)];
      if (colour.length !== 7 || Math.min(x, 15 - x) + Math.min(y, 15 - y) < 4) return [];
      const found = hexAt(large, 512, x * 32 + 16, y * 32 + 16);
      return found === colour ? [] : [`${x},${y}: ${colour} is ${found}`];
    });
    expect(wrong).toEqual([]);
    await page.keyboard.press("Control+z");
    await expect(page.getByText("sample-bolt.svg")).toBeVisible();
    await expect(page.getByText("1 pixel painted by you")).toBeVisible();
  });

  test("two tabs with different work: neither is lost", async ({ page, context }) => {
    const other = await context.newPage();
    for (const [address, name] of [["/generator/", "Text"], ["/", "Letters or an emoji"]] as const) {
      const field = (one: Page) => one.getByRole("textbox", { name, exact: true });
      for (const one of [page, other]) await open(one, address);
      // What changes in the first second after opening does not count as somebody's own work.
      await settle(other, 1200);
      for (const [one, letter] of [[page, "A"], [other, "B"]] as const) {
        await field(one).fill(letter);
        await settle(one, 1000);
      }
      await page.reload();
      await expect(field(page)).toHaveValue("B");
      await page.getByRole("button", { name: "Show the other one" }).click();
      await expect(field(page)).toHaveValue("A");
      await page.getByRole("button", { name: "Switch back" }).click();
      await expect(field(page)).toHaveValue("B");
    }
  });

  test("a picture from the computer: drawn, kept, refused when damaged, and gone with Undo", async ({ page }) => {
    await open(page, "/generator/");
    const start = await boardColours(page);
    const upload = (name: string, mimeType: string, buffer: Buffer) => choose(page, () => more(page, "Open a picture or a ZIP"), { name, mimeType, buffer });
    await upload("raft.png", "image/png", await pictureFile(page, 300, 200, "#1f6feb", [50, 0, 200, 200]));
    await expect(page.getByText("raft.png")).toBeVisible();
    // Two thirds of the width, all of the height, and nothing behind it.
    const blue = "#1f6feb";
    await expect.poll(async () => (await boardColours(page))[cell(8, 8)]).toBe(blue);
    const drawn = await boardColours(page);
    expect([drawn[cell(1, 8)], drawn[cell(14, 8)]]).toEqual(["transparent", "transparent"]);
    // A photo has no vector form, so there is no file that could change with the theme.
    await part(page, "Dark version");
    await expect(page.getByRole("switch", { name: "Other colours in dark themes" })).toBeDisabled();
    await expect(page.getByText("Only favicon.svg can change with the theme.")).toBeVisible();
    await expect(page.getByText("A photo or PNG has no vector outline.").first()).toBeVisible();
    const download = await downloadZip(page);
    keep("picture.zip", await download.path());
    const zip = await filesIn(download);
    expect(Object.keys(zip)).not.toContain("favicon.svg");
    expect(read(zip["head.html"])).not.toContain("svg");
    expect(hexAt(await pixelsIn(page, zip["icon-512.png"]), 512, 256, 256)).toBe(blue);
    expect(hexAt(await pixelsIn(page, zip["apple-touch-icon.png"]), 180, 4, 4)).not.toBe("transparent");

    // Neither a damaged picture nor another file under its name takes the work away.
    await upload("torn.png", "image/png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]));
    await expect(page.getByText("The image could not be decoded.")).toBeVisible();
    await upload("letter.png", "image/png", Buffer.from("Dear Sir or Madam"));
    await expect(page.getByText("Use a PNG, JPEG, WebP, AVIF, GIF, BMP, ICO or SVG picture.")).toBeVisible();
    await expect(page.getByText("raft.png")).toBeVisible();

    await page.reload();
    await expect(page.getByText("raft.png")).toBeVisible();
    await expect.poll(async () => (await boardColours(page)).join()).toBe(drawn.join());
    await more(page, "Start over");
    await expect.poll(async () => (await boardColours(page)).join()).toBe(start.join());
    await undoIn(page).click();
    await expect.poll(async () => (await boardColours(page)).join()).toBe(drawn.join());
  });

  test("a large photo that was stored on its side stands upright, and does not tell where it was taken", async ({ page }) => {
    await open(page, "/generator/");
    const upload = (name: string, mimeType: string, buffer: Buffer) => choose(page, () => more(page, "Open a picture or a ZIP"), { name, mimeType, buffer });
    const taken = await photo(page, 6000, 3750, "Otter Street 5");
    expect(taken.includes("Otter")).toBe(true);
    await upload("holiday.jpg", "image/jpeg", taken);
    await expect(page.getByText("holiday.jpg")).toBeVisible();
    await expect.poll(async () => (await boardColours(page))[cell(0, 8)]).toBe("transparent");
    const colours = await boardColours(page);
    expect([colours[cell(8, 2)], colours[cell(8, 13)]]).toEqual([expect.stringMatching(/^#[c-f].[0-3].[0-3].$/), expect.stringMatching(/^#[0-3].[2-5].[c-f].$/)]);
    const download = await downloadZip(page);
    const zip = await filesIn(download);
    expect(Object.keys(zip).filter((name) => name.startsWith("design/"))).toEqual(["design/faviconforge.json", "design/holiday.png"]);
    expect(pngSize(zip["design/holiday.png"])).toEqual([640, 1024]);
    for (const [name, bytes] of Object.entries(zip)) expect(Buffer.from(bytes).includes("Otter"), name).toBe(false);
    // The copy is all that the design needs.
    await more(page, "Start over");
    await upload("favicons.zip", "application/zip", readFileSync(await download.path()));
    await expect(page.getByText("holiday.png")).toBeVisible();
    await expect.poll(async () => (await boardColours(page)).join()).toBe(colours.join());
  });

  /** What the classic design writes, in its own words. The generator is not open then. */
  const write = async (page: Page, letter: string) => {
    await page.goto("/privacy/");
    await page.evaluate((value) => {
      localStorage.setItem("faviconforge:design:v1", JSON.stringify({ source: "text", text: value, fontId: "inter", fontWeight: 900, textColor: "#ffd23f", bgMode: "solid", bgColor: "#101820", shape: "circle", scale: 60 }));
      localStorage.setItem("faviconforge:webapp:v1", JSON.stringify({ name: "Quiet Quarry", basePath: "/img/", useDefaultName: false }));
    }, letter);
  };
  test("opens the icon of the classic design, and leaves it where it is", async ({ page }) => {
    const text = page.getByRole("textbox", { name: "Text", exact: true });
    const theirs = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith("faviconforge:"))));
    await write(page, "Q");
    const kept = await theirs();
    expect(Object.keys(kept)).toHaveLength(2);
    await open(page, "/generator/");
    await expect(text).toHaveValue("Q");
    await expect(page.getByRole("textbox", { name: "Site name" }).first()).toHaveValue("Quiet Quarry");
    await expect(page.getByRole("radio", { name: "Circle" })).toBeChecked();
    await expect.poll(async () => (await boardColours(page))[cell(8, 1)]).toBe("#101820");
    await expect(page.getByText("Kept in this browser")).toBeVisible();
    // It is what this design opens with, not a change that somebody made here.
    await expect(page.getByRole("button", { name: "Undo", exact: true })).toBeDisabled();
    await page.reload();
    await expect(text).toHaveValue("Q");
    expect(await theirs()).toEqual(kept);
    // Changed there and not here: the newer one opens, one step away from the older one.
    await write(page, "R");
    await page.goto("/generator/");
    await expect(text).toHaveValue("R");
    await page.keyboard.press("Control+z");
    await expect(text).toHaveValue("Q");
    // Changed in both: nothing is taken away, the other one is offered.
    await text.fill("Mine");
    await settle(page, 1000);
    await write(page, "S");
    await page.goto("/generator/");
    await expect(text).toHaveValue("Mine");
    await page.getByRole("button", { name: "Open that version" }).click();
    await expect(text).toHaveValue("S");
    await page.keyboard.press("Control+z");
    await expect(text).toHaveValue("Mine");
    expect(JSON.parse((await theirs())["faviconforge:design:v1"])).toMatchObject({ text: "S" });
    // Starting over here is no reason to bring it back, and the button that deletes everything deletes it too.
    await more(page, "Start over");
    await settle(page, 1000);
    await page.reload();
    await settle(page, 600);
    await expect(text).toHaveValue("F");
    await page.goto("/privacy/");
    await expect(page.getByText("The icon you made in the classic design")).toBeVisible();
    await page.getByRole("button", { name: "Delete the saved work" }).click();
    await expect(page.getByText("There is no work in this browser.")).toBeVisible();
    expect(await theirs()).toEqual({});
    await undoIn(page).click();
    await expect(page.getByText("The icon you made in the classic design")).toBeVisible();
    expect(Object.keys(await theirs())).toHaveLength(2);
  });

  test("an icon of the classic design is kept here before it counts as known", async ({ page }) => {
    // The page goes away in the very moment in which it notes that it knows this icon.
    await page.addInitScript(() => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
        write.call(this, key, value);
        if (key !== "loadout.classic.icon" || sessionStorage.getItem("left")) return;
        window.dispatchEvent(new Event("pagehide"));
        const own = Object.entries(localStorage).filter(([name]) => !name.startsWith("faviconforge:"));
        sessionStorage.setItem("left", JSON.stringify(own));
      };
    });
    await write(page, "Q");
    await page.goto("/generator/");
    await expect(page.getByRole("textbox", { name: "Text", exact: true })).toHaveValue("Q");
    const left = JSON.parse((await page.evaluate(() => sessionStorage.getItem("left"))) ?? "[]") as [string, string][];
    expect(left.filter(([, value]) => value.includes('"text":"Q"'))).toHaveLength(1);
  });

  test("letters and colours in the address", async ({ page }) => {
    await open(page, "/generator/?text=K&bg=0a6c80&ink=ffd23f");
    await expect(page.getByRole("textbox", { name: "Text", exact: true })).toHaveValue("K");
    await expect(page.getByRole("textbox", { name: "Letter colour Hex value" })).toHaveValue("#ffd23f");
    await expect(page).toHaveURL(/\/generator\/$/);
  });

  test("numbers are read in the digits of any keyboard, and what is out of range is put right", async ({ page }) => {
    await open(page, "/generator/");
    const field = page.getByRole("textbox", { name: "Size of the mark" });
    const slider = page.getByRole("slider", { name: "Size of the mark" });
    for (const [typed, value] of [["８０", "80"], ["٥٥", "55"], ["47,4", "47"], ["-3", "20"], ["9999", "140"], ["wide", "140"]]) {
      await field.click();
      await page.keyboard.type(typed);
      await page.keyboard.press("Tab");
      await expect(slider, typed).toHaveValue(value);
      await expect(field, typed).toHaveValue(value);
    }
  });

  test("with the keyboard alone", async ({ page }) => {
    await open(page, "/generator/");
    const board = page.getByRole("application", { name: "The 16 pixel icon, magnified" });
    for (let press = 0; press < 80 && !(await board.evaluate((element) => element === document.activeElement)); press++) await page.keyboard.press("Tab");
    await expect(board).toBeFocused();
    await page.keyboard.press("PageDown");
    await page.keyboard.press("Home");
    for (const key of ["ArrowUp", "ArrowRight", "Space"]) await page.keyboard.press(key);
    await page.keyboard.down("Shift");
    for (const key of ["ArrowRight", "ArrowRight"]) await page.keyboard.press(key);
    await page.keyboard.up("Shift");
    await expect(page.getByText("3 pixels painted by you")).toBeVisible();
    // Shift alone paints as well, and every time it is held down is a step of its own.
    await page.keyboard.press("ArrowUp");
    for (const count of [4, 5]) {
      await page.keyboard.press("Shift+ArrowRight");
      await expect(page.getByText(`${count} pixels painted by you`)).toBeVisible();
    }
    await page.keyboard.press("Control+z");
    await expect(page.getByText("4 pixels painted by you")).toBeVisible();
    await page.keyboard.press("Control+z");
    await expect(page.getByText("3 pixels painted by you")).toBeVisible();
    for (const key of ["Home", "PageDown", "ArrowUp", "ArrowRight", "ArrowRight", "ArrowRight"]) await page.keyboard.press(key);
    await page.keyboard.press("m");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Space");
    await expect(page.getByText("5 pixels painted by you")).toBeVisible();
    await page.keyboard.press("Control+z");
    await page.keyboard.press("Control+z");
    await expect(page.getByText("Click or drag to paint pixels.")).toBeVisible();
    await page.keyboard.press("Control+y");
    const zip = await filesIn(await save(page, () => page.keyboard.press("Control+s")));
    const small = await pixelsIn(page, zip["favicon-16x16.png"]);
    expect([1, 2, 3].map((x) => hexAt(small, 16, x, 14))).toEqual(["#ffffff", "#ffffff", "#ffffff"]);
  });

  test("painted pixels change with the colours they were painted in, and others stay", async ({ page }) => {
    await open(page, "/");
    // On the home page a stroke flips to the letter or to the background, whatever they look like.
    await drawLine(page, 16, [1, 14], [4, 14]);
    await drawLine(page, 16, [5, 4]);
    const flipped = async () => {
      const cells = await boardColours(page);
      return [cells[cell(1, 14)], cells[cell(5, 4)]];
    };
    await expect.poll(flipped).toEqual(["#ffffff", "#e8481c"]);
    await page.getByRole("button", { name: "Lagoon" }).click();
    await expect.poll(flipped).toEqual(["#c8fff2", "#0a6c80"]);
    await page.getByRole("link", { name: "Open in the generator" }).click();
    await expect.poll(flipped).toEqual(["#c8fff2", "#0a6c80"]);
    await page.getByLabel("Another colour").fill("#1f6feb");
    await drawLine(page, 16, [8, 14]);
    await page.getByRole("button", { name: "Moss" }).click();
    const moss = await boardColours(page);
    expect(moss[cell(8, 14)]).toBe("#1f6feb");
    expect(moss[cell(5, 4)]).toBe("#2c7a3a");
    expect([moss[cell(1, 14)], moss[cell(5, 4)]]).toEqual([await page.getByRole("textbox", { name: "Letter colour Hex value" }).first().inputValue(), await page.getByRole("textbox", { name: "Background colour Hex value" }).first().inputValue()]);
  });

  test("the dropper paints nothing, however far the hand slides", async ({ page }) => {
    await open(page, "/generator/");
    await page.keyboard.press("i");
    await drawLine(page, 16, [8, 1], [13, 1]);
    await expect(page.getByRole("button", { name: "Pencil" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Click or drag to paint pixels.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Undo", exact: true })).toBeDisabled();
    // Now it paints with the colour that was taken.
    await drawLine(page, 16, [5, 8]);
    await expect.poll(async () => (await boardColours(page))[cell(5, 8)]).toBe("#e8481c");
    // A see-through pixel has no colour. What makes such pixels is the eraser.
    await page.keyboard.press("i");
    await drawLine(page, 16, [0, 0]);
    await expect(page.getByRole("button", { name: "Eraser" })).toHaveAttribute("aria-pressed", "true");
  });

  test("a step back leads to the size it changes", async ({ page }) => {
    await open(page, "/generator/");
    const tab = (name: string) => page.getByRole("tab", { name, exact: true });
    await drawLine(page, 16, [1, 14]);
    await expect(page.getByText("1 pixel painted by you")).toBeVisible();
    await tab("32 px").click();
    await drawLine(page, 32, [2, 29], [4, 29]);
    await expect(page.getByText("3 pixels painted by you")).toBeVisible();
    await tab("Large").click();
    await page.keyboard.press("Control+z");
    await expect(tab("32 px")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Click or drag to paint pixels.")).toBeVisible();
    await page.keyboard.press("Control+z");
    await expect(tab("16 px")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Click or drag to paint pixels.")).toBeVisible();
    await page.keyboard.press("Control+y");
    await page.keyboard.press("Control+y");
    await expect(tab("32 px")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("3 pixels painted by you")).toBeVisible();
    // A step that changes the design leaves the view alone.
    await page.getByRole("button", { name: "Moss" }).click();
    await tab("Phone").click();
    await page.keyboard.press("Control+z");
    await expect(tab("Phone")).toHaveAttribute("aria-selected", "true");
  });

  test("letters of every script, and emoji whose parts do not join", async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, "/generator/");
    const seen: Record<string, unknown> = {};
    for (const [name, letters] of Object.entries({ arabic: "م", hindi: "कि", japanese: "あ" })) {
      await page.getByRole("textbox", { name: "Text", exact: true }).fill(letters);
      await expect(checksOf(page).getByRole("listitem")).not.toHaveCount(0);
      await settle(page, 700);
      await page.locator(".desk-stage").screenshot({ path: `${pictures}/letters-${name}.jpg`, ...shot });
      seen[name] = { check: await page.locator(".check").innerText(), files: await checksOf(page).innerText() };
    }
    await page.locator(".choices label", { hasText: "Emoji" }).click();
    const field = page.getByRole("textbox", { name: "Emoji" });
    for (const [name, emoji] of Object.entries({ astronaut: "👩‍🚀", flag: "🇵🇱", keycap: "7️⃣", apart: "🐙‍🚀" })) {
      await field.fill(emoji);
      await expect(field, name).toHaveValue(emoji);
      const zip = await filesIn(await downloadZip(page));
      const large = await pixelsIn(page, zip["icon-maskable-512.png"]);
      // The box around everything that is not background.
      let [left, top, right, bottom] = [512, 512, -1, -1];
      for (let at = 0; at < large.length; at += 4) {
        if (Math.abs(large[at] - 232) + Math.abs(large[at + 1] - 72) + Math.abs(large[at + 2] - 28) < 40) continue;
        const [x, y] = [(at / 4) % 512, Math.floor(at / 4 / 512)];
        [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
      }
      seen[name] = { left, top, right, bottom };
      await settle(page, 300);
      await page.locator(".desk-stage").screenshot({ path: `${pictures}/letters-${name}.jpg`, ...shot });
      const [across, down] = [right - left + 1, bottom - top + 1];
      // One picture is about as wide as it is high. Two that stand side by side are twice as wide, if nothing was cut off.
      if (name === "apart") expect(across / down).toBeGreaterThan(1.8);
      else expect(across / down, name).toBeLessThan(1.7);
      expect(Math.abs(left + right - 511), `${name} is in the middle`).toBeLessThan(8);
    }
    note("letters.json", seen);
  });

  test("every view and part has a picture", async ({ page }) => {
    await open(page, "/generator/");
    await page.screenshot({ path: `${pictures}/desk-16.jpg`, ...shot });
    for (const [name, file] of [["32 px", "32"], ["Large", "large"], ["Browser", "browser"], ["Phone", "phone"]] as const) {
      await page.getByRole("tab", { name, exact: true }).click();
      await settle(page, 400);
      await page.screenshot({ path: `${pictures}/desk-${file}.jpg`, ...shot });
    }
    await page.getByRole("textbox", { name: "Text", exact: true }).fill("Fox");
    await page.getByRole("tab", { name: "Site", exact: true }).click();
    await page.getByRole("tab", { name: "16 px" }).click();
    await settle(page, 700);
    await page.screenshot({ path: `${pictures}/desk-hard.jpg`, ...shot });
  });
});

test.describe("inspector", () => {
  test("takes an old file apart and makes the missing sizes from it", async ({ page }) => {
    await page.goto("/inspector/");
    await settle(page);
    await expect(page.getByRole("heading", { name: "6 of 8 sizes are missing" })).toBeVisible();
    const [large, small] = decodeIco(oldIcon().bytes);
    await page.getByRole("button", { name: "Make the missing sizes" }).click();
    await expect(page.getByRole("heading", { name: "Favicon generator" })).toBeAttached();
    await expect(page.getByText("homepage-1999.png")).toBeVisible();
    const zip = await filesIn(await downloadZip(page));
    // The two old pictures are in the new file as they were, pixel for pixel.
    const [new16, new32] = decodeIco(zip["favicon.ico"]);
    const seen = (pixels: ArrayLike<number> | undefined) => Array.from({ length: (pixels?.length ?? 0) / 4 }, (_, index) => (pixels?.[index * 4 + 3] ? Array.from({ length: 4 }, (_, channel) => pixels[index * 4 + channel]).join() : ""));
    expect(seen(new16.pixels)).toEqual(seen(small.pixels));
    expect(seen(new32.pixels)).toEqual(seen(large.pixels));
    expect(pngSize(zip["apple-touch-icon.png"])).toEqual([180, 180]);
  });

  test("reads files of every kind, and a set that was made here", async ({ page }) => {
    await page.goto("/inspector/");
    await settle(page);
    const pickButton = () => page.getByRole("button", { name: "Choose a file" }).click();
    const plain = (side: number) => ({ width: side, height: side, data: new Uint8Array(side * side * 4).fill(200) });
    await choose(page, pickButton, { name: "tiny.ico", mimeType: "image/x-icon", buffer: Buffer.from(encodeIco([plain(16), plain(48)])) });
    await expect(page.getByRole("heading", { name: "6 of 8 sizes are missing" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^48 × 48 px/ })).toHaveAttribute("aria-pressed", "true");
    const saved = await save(page, () => page.getByRole("button", { name: "Save as PNG" }).click());
    expect(saved.suggestedFilename()).toBe("tiny-48x48.png");

    await page.goto("/");
    await settle(page);
    const download = await downloadZip(page);
    const whole = await filesIn(download);
    await page.goto("/inspector/");
    await settle(page);
    await choose(page, pickButton, { name: "favicons.zip", mimeType: "application/zip", buffer: readFileSync(await download.path()) });
    await expect(page.getByRole("heading", { name: "Every size is there" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Nothing is wrong with it" })).toBeVisible();
    await settle(page, 400);
    await page.screenshot({ path: `${pictures}/inspector-whole-set.jpg`, fullPage: true, ...shot });

    // The same set with one file missing and two of them cut off.
    const { "icon-512.png": gone, ...rest } = whole;
    expect(gone.length).toBeGreaterThan(1000);
    const poor = zipSync({ ...rest, "favicon.ico": whole["favicon.ico"].slice(0, 30), "icon-192.png": whole["icon-192.png"].slice(0, 700) });
    await choose(page, pickButton, { name: "poor.zip", mimeType: "application/zip", buffer: Buffer.from(poor) });
    await expect(page.getByRole("heading", { name: "2 of 8 sizes are missing" })).toBeVisible();
    await expect(page.getByText("A picture in icon-192.png is damaged")).toBeVisible();
    await expect(page.getByText("favicon.ico is damaged", { exact: true })).toBeVisible();
    await expect(page.getByText("site.webmanifest names files that are not here")).toBeVisible();
    await expect(page.getByText("Not found: icon-512.png")).toBeVisible();

    // A folder full of old icons, with long names. It is called like the one in our own ZIPs, but it is not ours.
    const many = Object.fromEntries(Array.from({ length: 120 }, (_, index) => [`design/a-rather-long-name-for-an-icon-${index + 1}.ico`, encodeIco([plain(16 + (index % 3) * 16)])]));
    await choose(page, pickButton, { name: "many.zip", mimeType: "application/zip", buffer: Buffer.from(zipSync(many)) });
    await expect(page.locator(".cut-strip li")).toHaveCount(120);
    await expect(page.getByText(/^120 pictures, \d+ KB$/)).toBeVisible();
    // The page has moved to the answer. The largest picture is chosen. It is the last, and in sight all the same.
    await expect(page.locator(".cut-strip [aria-pressed=true]")).toBeInViewport();
    await expect(page.locator(".cut-front")).toBeInViewport({ ratio: 0.99 });
    await settle(page, 700);
    await page.screenshot({ path: `${pictures}/inspector-opened.jpg`, ...shot });
    // What is missing is not far below.
    expect((await page.getByRole("heading", { name: "5 of 8 sizes are missing" }).boundingBox())?.y).toBeLessThan(960);
    expect(await overflow(page)).toEqual([]);
    // A file name in the list of the needs leads back up to its picture.
    await page.getByRole("button", { name: "a-rather-long-name-for-an-icon-2.ico" }).last().click();
    await expect(page.locator(".cut-front")).toBeInViewport();
    await expect(page.locator(".cut-strip [aria-pressed=true]")).toBeInViewport();
    // A whole library of icons is refused, and says why.
    const library = Object.fromEntries(Array.from({ length: 401 }, (_, index) => [`${index}.svg`, new TextEncoder().encode("<svg/>")]));
    await choose(page, pickButton, { name: "library.zip", mimeType: "application/zip", buffer: Buffer.from(zipSync(library)) });
    await expect(page.getByText("There are more than 400 pictures in it.")).toBeVisible();
    await expect(page.locator(".cut-strip li")).toHaveCount(120);
    await page.screenshot({ path: `${pictures}/inspector-many.jpg`, fullPage: true, ...shot });
    await choose(page, pickButton, { name: "poor.zip", mimeType: "application/zip", buffer: Buffer.from(poor) });
    await expect(page.getByRole("heading", { name: "2 of 8 sizes are missing" })).toBeVisible();

    // Not an icon at all: what was open stays open.
    const milk = Buffer.from("Buy milk");
    await choose(page, pickButton, { name: "notes.txt", mimeType: "text/plain", buffer: milk });
    await expect(page.getByText("notes.txt is not a file this app can open.")).toBeVisible();
    await choose(page, pickButton, { name: "notes.zip", mimeType: "application/zip", buffer: Buffer.from(zipSync({ "notes.txt": new Uint8Array(milk) })) });
    await expect(page.getByText("There is no icon in notes.zip")).toBeVisible();
    await choose(page, pickButton, { name: "half.zip", mimeType: "application/zip", buffer: Buffer.from(poor.subarray(0, 900)) });
    await expect(page.getByText("The ZIP file is damaged or not complete.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "2 of 8 sizes are missing" })).toBeVisible();
  });
});

test("on a phone: paint, design, check, download, and the draft after a reload", async ({ browser }) => {
  const context = await browser.newContext({ viewport: sizes.phone, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await open(page, "/generator/");
  const pane = (name: string) => page.getByRole("navigation", { name: "Workspace" }).getByRole("button", { name }).tap();
  const picture = async (name: string) => {
    await settle(page, 300);
    await page.screenshot({ path: `${pictures}/desk-phone-${name}.jpg`, ...shot });
  };
  const box = await page.locator(".board-cells").boundingBox();
  if (!box) throw new Error("no board");
  for (const x of [1, 2]) await page.touchscreen.tap(box.x + (box.width / 16) * (x + 0.5), box.y + (box.height / 16) * 14.5);
  await expect(page.getByText("2 pixels painted by you")).toBeVisible();
  await picture("pixels");
  await pane("Design");
  await page.getByRole("button", { name: "Lagoon" }).tap();
  await picture("design");
  await pane("Check");
  await picture("check");
  await expect(page.getByRole("heading", { name: "Reads well at 16 px" })).toBeVisible();
  await expect(checksOf(page)).toBeVisible();
  await pane("Files");
  await picture("files");
  const zip = await filesIn(await downloadZip(page));
  const small = await pixelsIn(page, zip["favicon-16x16.png"]);
  // They were painted in the colour of the letter, so they have the one of Lagoon now.
  expect([1, 2].map((x) => hexAt(small, 16, x, 14))).toEqual(["#c8fff2", "#c8fff2"]);
  await page.reload();
  await expect(page.getByText("2 pixels painted by you")).toBeVisible();
  await pane("Design");
  await expect(page.getByRole("button", { name: "Lagoon" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Menu", exact: true }).tap();
  await picture("menu");
  await context.close();
});

test("two fingers zoom in on the small pixels, and paint nothing", async ({ browser }) => {
  const context = await browser.newContext({ viewport: sizes.phone, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await open(page, "/generator/");
  await page.getByRole("tab", { name: "32 px" }).tap();
  await expect(page.getByText("Tap or drag to paint pixels. Two fingers zoom in.")).toBeVisible();
  const box = await page.locator(".board-cells").boundingBox();
  if (!box) throw new Error("no board");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const hand = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", ...points: number[]) => hand.send("Input.dispatchTouchEvent", { type, touchPoints: points.map((from, id) => ({ x: x + from, y: y + from, id })) });
  // One finger is always there first.
  await touch("touchStart", -10);
  await touch("touchStart", -10, 10);
  for (let far = 15; far <= 80; far += 5) await touch("touchMove", -far, far);
  await touch("touchEnd");
  await settle(page, 400);
  await expect(page.getByText("Tap or drag to paint pixels. Two fingers zoom in.")).toBeAttached();
  expect(await page.evaluate(() => visualViewport?.scale ?? 1)).toBeGreaterThan(1.5);
  await page.screenshot({ path: `${pictures}/desk-phone-zoomed.jpg`, ...shot });
  await context.close();
});

// From right to left everything changes sides but the icon. And a name can be as long as the field allows.
test("a long name begins in sight wherever a browser or a phone shows it", async ({ browser }) => {
  const name = "Smith & Sons Plumbing and Heating Services";
  for (const width of [360, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await context.newPage();
    await open(page, "/generator/");
    await page.locator(".address input").fill(name);
    for (const view of ["browser", "phones"]) {
      await page.locator(`#view-${view}`).click();
      await settle(page, 400);
      expect(await misplaced(page, name), `${view} at ${width} px`).toEqual([]);
      expect(await page.locator(".window-address").evaluateAll((bars) => bars.filter((bar) => bar.scrollHeight > bar.clientHeight).length), "addresses on two lines").toBe(0);
      await page.screenshot({ path: `${pictures}/name-${width}-${view}.jpg`, ...shot });
    }
    await context.close();
  }
});

// The server writes "1.6 KB". A German browser writes "1,6 KB", and React draws the page anew when the first text is not the server's.
for (const [locale, size] of [
  ["de-DE", "1,6 KB"],
  ["ar-EG", "١٫٦ KB"],
]) {
  test.describe(`in a browser set to ${locale}`, () => {
    test.use({ locale });

    test("every page wakes up as it was sent, and then counts like the browser", async ({ page }) => {
      const problems = watch(page);
      for (const address of ["/inspector/", "/faq/", "/privacy/", "/", "/generator/"]) {
        await page.goto(address);
        await settle(page);
        expect(problems, address).toEqual([]);
        if (address === "/") await expect(page.locator(".tree-files li", { hasText: "apple-touch-icon.png" }).locator(".tree-size")).toHaveText(size);
      }
      await expect(page.locator(".file-group li", { hasText: "apple-touch-icon.png" }).locator(".file-size").first()).toHaveText(size);
    });
  });
}

test("in Arabic, with a site name of sixty letters", async ({ browser }) => {
  const long = "Donaudampfschifffahrtsgesellschaftskapitänsmützenfabrikantin";
  expect(long).toHaveLength(60);
  const wide: string[] = [];
  for (const small of [false, true]) {
    const context = await browser.newContext({ viewport: small ? { width: 360, height: 740 } : sizes.desktop, isMobile: small, hasTouch: small });
    const page = await context.newPage();
    const look = async (name: string, whole = small) => {
      await settle(page, 400);
      for (const found of await overflow(page)) wide.push(`${small ? "phone" : "desktop"} ${name}: ${found}`);
      await page.screenshot({ path: `${pictures}/ar-${small ? "phone-" : ""}${name}.jpg`, fullPage: whole, ...shot });
    };
    const go = async (route: string) => {
      await page.goto(`${route}?lang=ar`);
      await page.waitForFunction(() => document.documentElement.dir === "rtl");
      await settle(page);
    };
    await go("/generator/");
    await page.locator(".address input").fill(long);
    await drawLine(page, 16, [2, 14]);
    await expect.poll(async () => (await boardColours(page))[cell(2, 14)]).toBe("#ffffff");
    await look("generator");
    await page.locator("#view-browser").click();
    await look("browser");
    expect(await misplaced(page, long)).toEqual([]);
    await page.locator("#view-phones").click();
    await look("phones");
    expect(await misplaced(page, long)).toEqual([]);
    if (small) {
      for (const [index, name] of ["design", "check", "files"].entries()) {
        await page.locator(".phone-nav nav button").nth(index + 1).click();
        await look(name);
      }
    }
    const zip = await filesIn(await save(page, () => page.locator(".download .btn.main:not(.download-more):visible").click()));
    expect(hexAt(await pixelsIn(page, zip["favicon-16x16.png"]), 16, 2, 14)).toBe("#ffffff");
    expect(JSON.parse(read(zip["site.webmanifest"]))).toMatchObject({ name: long });
    await go("/");
    await look("home", true);
    // The line that blinks in the headline stands where the next letter goes.
    const field = page.locator(".typed");
    const side = () =>
      field.evaluate((box) => {
        const { left, right } = box.getBoundingClientRect();
        const line = box.querySelector(".typed-caret")?.getBoundingClientRect();
        return line && line.left + line.right > left + right ? "right" : "left";
      });
    expect(await side()).toBe("right");
    await field.locator("input").fill("ع");
    expect(await side()).toBe("left");
    await go("/inspector/");
    await look("inspector", true);
    await context.close();
  }
  expect(wide).toEqual([]);
});

// The sizes and the order in the tags decide which file a browser takes. Only the browser can tell.
test("Chrome asks for favicon.svg and for nothing else", async ({ page }) => {
  await open(page, "/");
  const zip = await filesIn(await downloadZip(page));
  const head = read(zip["head.html"]);
  // Next.js writes its own tags. It measures the first picture in the ICO for them.
  const { width } = decodeIco(zip["favicon.ico"])[0];
  const pages: Record<string, string> = {
    html: head,
    next: `<link rel="icon" href="/favicon.ico" sizes="${width}x${width}" type="image/x-icon"><link rel="icon" href="/favicon.svg" sizes="any" type="image/svg+xml">`,
    "old-tags": head.replace('ico" sizes="32x32"', 'ico" sizes="16x16 32x32 48x48"'),
  };
  const asked: Record<string, string[]> = Object.fromEntries(Object.keys(pages).map((name) => [name, []]));
  const server = createServer((request, response) => {
    const [, folder, name = ""] = (request.url ?? "").split("/");
    if (!pages[folder]) return void response.writeHead(404).end();
    if (!name) return void response.writeHead(200, { "content-type": "text/html" }).end(`<!doctype html><title>${folder}</title>${pages[folder].replaceAll('href="/', `href="/${folder}/`)}<p>${folder}`);
    asked[folder].push(name);
    const bytes = zip[name];
    response.writeHead(bytes ? 200 : 404, { "content-type": name.endsWith("svg") ? "image/svg+xml" : name.endsWith("ico") ? "image/x-icon" : name.endsWith("png") ? "image/png" : "application/json" }).end(bytes);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("no address");
  for (const name of Object.keys(pages)) {
    await page.goto(`http://127.0.0.1:${address.port}/${name}/`);
    await page.waitForTimeout(900);
  }
  server.close();
  note("favicon-asked.json", asked);
  expect(asked).toMatchObject({ html: ["favicon.svg"], next: ["favicon.svg"] });
  // Tags that name all three sizes send Chrome on to the ICO, which has no dark version.
  expect(asked["old-tags"]).toEqual(["favicon.svg", "favicon.ico"]);
});

// Every script has letters of another height and width, and some of them run from right to left.
const scripts = {
  ar: "أيقونة صغيرة لكل موقع افتح الصورة ثم اختر اللون المناسب",
  ur: "ٹیب میں چھوٹا آئیکن بڑی فائل ڈاؤن لوڈ کریں رنگ چنیں",
  hi: "छोटा आइकन हर वेबसाइट के लिए चित्र खोलें रंग चुनें और बदलें",
  uk: "маленький значок для кожного сайту відкрити зображення вибрати колір",
  ja: "画像 小さな アイコ サイズ 選ぶ 開く 色を タブで ファイ 変える",
} as const;
test("every script fits, and headings are made of pixels where the font has the letters", async ({ browser }) => {
  test.setTimeout(240_000);
  const wide: string[] = [];
  for (const small of [false, true]) {
    const context = await browser.newContext({ viewport: small ? sizes.phone : sizes.desktop, isMobile: small, hasTouch: small });
    const page = await context.newPage();
    for (const [lang, sample] of Object.entries(scripts)) {
      for (const route of ["/", "/generator/", "/inspector/"]) {
        await page.goto(`${route}?lang=${lang}`);
        await page.waitForFunction((wanted) => document.documentElement.lang === wanted, lang);
        await settle(page, 300);
        await stretch(page, sample.split(" "), lang === "ja" ? "" : " ");
        await settle(page, 300);
        const where = `${lang}-${small ? "phone-" : ""}${nameOf(route)}`;
        for (const found of await overflow(page)) wide.push(`${where}: ${found}`);
        await page.screenshot({ path: `${pictures}/script-${where}.jpg`, fullPage: true, ...shot });
      }
      if (small || lang === "ja" || lang === "hi") continue;
      // A letter that the font does not have looks the same with and without it.
      const lacking = await page.evaluate(async (letters) => {
        const own = getComputedStyle(document.documentElement).getPropertyValue("--font-handjet").split(",")[0];
        await document.fonts.load(`40px ${own}`, letters);
        const draw = (font: string, letter: string) => {
          const canvas = Object.assign(document.createElement("canvas"), { width: 60, height: 60 });
          const ctx = canvas.getContext("2d");
          if (!ctx) return "";
          ctx.font = `40px ${font}`;
          ctx.fillText(letter, 10, 42);
          return canvas.toDataURL();
        };
        return [...new Set(letters)].filter((letter) => letter.trim() && draw(`${own}, serif`, letter) === draw("serif", letter));
      }, `${sample}${lang === "ur" ? "پچژکگٹڈڑںےہھی" : lang === "ar" ? "ابتثجحخدذرزسشصضطظعغفقكلمنهويءأإؤئةى" : "ґєіїҐЄІЇ"}`);
      expect(lacking, lang).toEqual([]);
    }
    await context.close();
  }
  expect(wide).toEqual([]);
});

// A browser that has just been opened takes its time with its store. One reload in three lost the last letter.
test("what was typed a moment before a reload is still there, on the first visit too", async ({ browser }) => {
  test.setTimeout(90_000);
  const lost: string[] = [];
  for (const letter of "ABCDEGHI") {
    const context = await browser.newContext();
    const page = await context.newPage();
    await open(page, "/");
    const field = page.getByRole("textbox", { name: "Letters or an emoji" });
    await field.fill(letter);
    await expect(field).toHaveValue(letter);
    await page.reload();
    await settle(page, 500);
    const found = await field.inputValue();
    if (found !== letter) lost.push(`${letter} is ${found}`);
    await context.close();
  }
  expect(lost).toEqual([]);
});

test("what the store of the browser has no time for is kept beside it, and the privacy page knows", async ({ page }) => {
  await page.addInitScript(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("No time", "AbortError");
    };
  });
  await open(page, "/");
  const field = page.getByRole("textbox", { name: "Letters or an emoji" });
  await field.fill("K");
  await page.goto("/privacy/");
  await expect(page.getByText("The icon you made on the home page")).toBeVisible();
  await page.goto("/");
  await expect(field).toHaveValue("K");
  await field.fill("S");
  await page.goto("/privacy/");
  await page.getByRole("button", { name: "Delete the saved work" }).click();
  await expect(page.getByText("There is no work in this browser.")).toBeVisible();
  await page.goto("/");
  await settle(page, 600);
  await expect(field).toHaveValue("F");
});

// On small tablets and in half a screen the header tore words apart in eleven languages: "Priva|cidad".
test("the tabs in the header keep their words whole, in every language and window", async ({ page }) => {
  test.setTimeout(150_000);
  const faults: string[] = [];
  for (const lang of ["en", ...readdirSync("public/locales").map((file) => file.replace(".json", ""))]) {
    await page.setViewportSize({ width: 1440, height: 500 });
    await page.goto(`/faq/?lang=${lang}`);
    await page.waitForFunction((wanted) => document.documentElement.lang === wanted, lang);
    await settle(page, 200);
    for (const width of [1440, 1180, 1121, 1120, 1060, 1024, 1021, 1000, 960, 900, 861, 860, 768]) {
      await page.setViewportSize({ width, height: 500 });
      const found = await page.evaluate(() => {
        const lines = [...document.querySelectorAll<HTMLElement>(".site-head .tab")].filter((tab) => tab.checkVisibility() && tab.getBoundingClientRect().height > 49).map((tab) => `"${tab.innerText.trim()}" needs a second line`);
        const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        return wide > 0 ? [...lines, `the page is ${wide} px too wide`] : lines;
      });
      for (const fault of found) faults.push(`${lang} ${width}: ${fault}`);
    }
  }
  expect(faults).toEqual([]);
});

// Other languages need more room than English, and some phones are small.
test("holds words that are 40 % longer, on every window from 320 px", async ({ browser }) => {
  test.setTimeout(150_000);
  const wide: string[] = [];
  for (const width of [320, 768, 1024, 1280]) {
    const small = width < 700;
    const context = await browser.newContext({ viewport: { width, height: small ? 640 : 800 }, isMobile: small, hasTouch: small });
    const page = await context.newPage();
    const look = async (name: string) => {
      await settle(page, 200);
      await stretch(page);
      for (const found of await overflow(page)) wide.push(`${width} ${name}: ${found}`);
      await page.screenshot({ path: `${pictures}/long-${width}-${name}.jpg`, fullPage: small, ...shot });
    };
    for (const route of ["/", "/generator/", "/inspector/", "/faq/"]) {
      await page.goto(route);
      await look(nameOf(route));
      if (route !== "/generator/" || !small) continue;
      for (const pane of ["Design", "Check", "Files"]) {
        await page.goto(route);
        await settle(page);
        await page.getByRole("navigation", { name: "Workspace" }).getByRole("button", { name: pane }).tap();
        await look(pane.toLowerCase());
      }
    }
    await context.close();
  }
  expect(wide).toEqual([]);
});
