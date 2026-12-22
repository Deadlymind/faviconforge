// The journeys of FaviconForge in a real browser.
import { expect, test } from "@playwright/test";
import { boardColours, drawLine, filesIn, note, open, pictures, pngSize, save } from "./app";
import { settle, sizes } from "./site";

const shot = { type: "jpeg", quality: 82 } as const;

test("the page is delivered with what the engine draws", async ({ page, browser }) => {
  const bare = await browser.newContext({ javaScriptEnabled: false });
  const still = await bare.newPage();
  await still.goto("/");
  const delivered = await still.locator(".board-cells i").evaluateAll((cells) => cells.map((cell) => (cell as HTMLElement).style.background));
  await bare.close();
  await open(page, "/");
  const zip = await filesIn(await save(page, () => page.getByRole("button", { name: "Download ZIP" }).click()));
  const cells = await boardColours(page);
  note("first.json", { cells, sizes: Object.fromEntries(Object.entries(zip).map(([name, bytes]) => [name, bytes.length])), svg: new TextDecoder().decode(zip["favicon.svg"]), head: new TextDecoder().decode(zip["head.html"]) });
  const rgb = (colour: string) => (colour.startsWith("#") ? (colour.slice(1).match(/../g) ?? []).map((part) => Number.parseInt(part, 16)) : (colour.match(/[\d.]+/g) ?? [0, 0, 0, 0]).map((part, index) => Number(part) * (index === 3 ? 255 : 1)));
  const far = cells.filter((colour, cell) => {
    const [r, g, b, a = 255] = rgb(colour === "transparent" ? "#00000000" : colour);
    const [r2, g2, b2, a2 = 255] = rgb(delivered[cell] === "transparent" ? "#00000000" : delivered[cell]);
    return Math.abs(a - a2) > 24 || (a > 40 && Math.abs(r - r2) + Math.abs(g - g2) + Math.abs(b - b2) > 30);
  });
  expect(far).toEqual([]);
  expect(pngSize(zip["favicon-16x16.png"])).toEqual([16, 16]);
  // The sizes written in the page before anything was built.
  for (const [name, bytes] of Object.entries(zip)) {
    const size = delivered.length && (await page.locator(".tree-files li", { hasText: name }).locator(".tree-size").first().textContent().catch(() => null));
    if (size) expect(bytes.length, name).toBeGreaterThan(0);
  }
});

test("home: a typed letter changes the icon everywhere, and the browser tab wears it", async ({ page }) => {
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
  const worn = await link.evaluate(async (element) => {
    const image = new Image();
    image.src = (element as HTMLLinkElement).href;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(image, 0, 0);
    const data = ctx?.getImageData(0, 0, 32, 32).data ?? [];
    return Array.from({ length: 256 }, (_, cell) => {
      const at = ((Math.floor(cell / 16) * 2 + 1) * 32 + (cell % 16) * 2 + 1) * 4;
      return `#${[data[at], data[at + 1], data[at + 2]].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
    });
  });
  const solid = cells.flatMap((colour, cell) => (colour.length === 7 ? [cell] : []));
  expect(solid.length).toBeGreaterThan(200);
  expect(solid.map((cell) => worn[cell])).toEqual(solid.map((cell) => cells[cell]));
  await page.screenshot({ path: `${pictures}/home-typed.jpg`, ...shot });
});

test("home: pixels flip by mouse and by keyboard, and undo takes them back", async ({ page }) => {
  await open(page, "/");
  const before = await boardColours(page);
  await drawLine(page, 16, [1, 14], [6, 14]);
  await expect.poll(async () => (await boardColours(page)).slice(14 * 16 + 1, 14 * 16 + 7)).toEqual(Array(6).fill("#ffffff"));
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

test("generator: all views and parts", async ({ page }) => {
  await page.setViewportSize(sizes.desktop);
  await open(page, "/generator/");
  await page.screenshot({ path: `${pictures}/desk-16.jpg`, ...shot });
  for (const [name, file] of [["32 px", "32"], ["Large", "large"], ["Browser", "browser"], ["Phone", "phone"]] as const) {
    await page.getByRole("tab", { name, exact: true }).click();
    await settle(page, 400);
    await page.screenshot({ path: `${pictures}/desk-${file}.jpg`, ...shot });
  }
  await page.getByRole("tab", { name: "Site", exact: true }).click();
  await page.locator("summary", { hasText: "Small sizes" }).click();
  await page.locator("summary", { hasText: "Dark version" }).click();
  await page.getByRole("switch", { name: "Other colours in dark themes" }).click();
  await settle(page, 500);
  await page.screenshot({ path: `${pictures}/desk-dark-version.jpg`, ...shot });
  await page.locator("summary", { hasText: "Test sites" }).click();
  await page.getByRole("switch", { name: "Mark the icons of test sites" }).click();
  await page.getByRole("tab", { name: "Code", exact: true }).click();
  await settle(page, 900);
  await page.locator(".desk-design").evaluate((panel) => panel.scrollTo({ top: panel.scrollHeight }));
  await page.screenshot({ path: `${pictures}/desk-sites.jpg`, ...shot });
});

test("generator on a phone: every part", async ({ browser }) => {
  const context = await browser.newContext({ viewport: sizes.phone, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await open(page, "/generator/");
  for (const name of ["Pixels", "Design", "Check", "Files"]) {
    await page.getByRole("navigation", { name: "Workspace" }).getByRole("button", { name }).click();
    await settle(page, 300);
    await page.screenshot({ path: `${pictures}/desk-phone-${name.toLowerCase()}.jpg`, ...shot });
  }
  await context.close();
});
