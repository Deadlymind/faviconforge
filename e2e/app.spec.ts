// The journeys of FaviconForge in a real browser.
import { expect, test } from "@playwright/test";
import { boardColours, filesIn, note, open, pictures, pngSize, save } from "./app";
import { settle } from "./site";

test("first picture: what the engine draws for the letter F", async ({ page }) => {
  await open(page, "/");
  await page.waitForTimeout(400);
  const cells = await boardColours(page);
  const zip = await filesIn(await save(page, () => page.getByRole("button", { name: "Download ZIP" }).click()));
  note("first.json", { cells, sizes: Object.fromEntries(Object.entries(zip).map(([name, bytes]) => [name, bytes.length])), svg: new TextDecoder().decode(zip["favicon.svg"]), head: new TextDecoder().decode(zip["head.html"]) });
  expect(pngSize(zip["favicon-16x16.png"])).toEqual([16, 16]);
});

test("specimen of the pixel font", async ({ page }) => {
  await page.goto("/");
  await settle(page);
  await page.evaluate(() => {
    const line = (style: string, text: string) => `<p style="margin:0;font-family:var(--pixel);line-height:1;${style}">${text}</p>`;
    const shapes = Array.from({ length: 17 }, (_, shape) => line(`font-size:64px;font-weight:600;font-variation-settings:'ELGR' 1,'ELSH' ${shape}`, `Pixel 16 shape ${shape}`)).join("");
    const grains = [1, 1.5, 2].map((grain) => [200, 400, 600, 800].map((weight) => line(`font-size:64px;font-weight:${weight};font-variation-settings:'ELGR' ${grain},'ELSH' 2`, `Type F, look up ${grain} ${weight}`)).join("")).join("");
    document.body.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;padding:24px;background:var(--tab)"><div>${shapes}</div><div>${grains}${line("font-size:28px;font-weight:640", "Open in the generator 28/640")}${line("font-size:24px;font-weight:600", "favicon-32x32.png 24/600")}${line("font-size:24px;font-weight:600;font-variation-settings:'ELGR' 2,'ELSH' 2", "favicon-32x32.png 24/600 fine")}</div></div>`;
  });
  await page.setViewportSize({ width: 1300, height: 1200 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${pictures}/specimen.jpg`, type: "jpeg", quality: 85, fullPage: true });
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
  // The picture in the tab has the pixels of the board.
  const cells = await boardColours(page);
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
  const middle = cells.flatMap((colour, cell) => (colour.length === 7 ? [cell] : []));
  expect(middle.length).toBeGreaterThan(200);
  expect(middle.map((cell) => worn[cell])).toEqual(middle.map((cell) => cells[cell]));
  await page.screenshot({ path: `${pictures}/home-typed.jpg`, type: "jpeg", quality: 82 });
});

test("home: pixels flip by mouse and by keyboard, and undo takes them back", async ({ page }) => {
  await open(page, "/");
  await page.waitForTimeout(300);
  const before = await boardColours(page);
  const board = page.getByRole("application", { name: "Your icon, 16 by 16 pixels" });
  const box = await board.boundingBox();
  if (!box) throw new Error("no board");
  const cell = box.width / 16;
  await page.mouse.move(box.x + cell * 1.5, box.y + cell * 14.5);
  await page.mouse.down();
  await page.mouse.move(box.x + cell * 6.5, box.y + cell * 14.5, { steps: 3 });
  await page.mouse.up();
  await expect.poll(async () => (await boardColours(page)).slice(14 * 16 + 1, 14 * 16 + 7)).toEqual(Array(6).fill("#ffffff"));
  await expect(page.getByText("6 pixels painted by you")).toBeVisible();
  await board.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("Space");
  await expect(page.getByText("7 pixels painted by you")).toBeVisible();
  await page.screenshot({ path: `${pictures}/home-painted.jpg`, type: "jpeg", quality: 82 });
  await page.getByRole("button", { name: "Undo", exact: true }).first().click();
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await boardColours(page)).join()).toBe(before.join());
});
