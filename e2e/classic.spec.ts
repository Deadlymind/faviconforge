// The icon that somebody makes in one design, looked for in the other. Runs with both designs behind the real web server.
import { expect, test } from "@playwright/test";
import { button, listen, open, shows, stored } from "./both/steps";

// The classic design never stores a picture. Leaving the page would lose it.
test("a picture that is open in the classic design stays open when the design changes", async ({ page, context }) => {
  const picture = "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR42mOQ6fHAihiGlgQAZyE8AY1gGdQAAAAASUVORK5CYII=";
  await open(page, "/generator/", "classic");
  await page.getByRole("tab", { name: "Image" }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: "duck.png", mimeType: "image/png", buffer: Buffer.from(picture, "base64") });
  await expect(page.getByText("duck.png").first()).toBeVisible();
  const opened = context.waitForEvent("page");
  await button(page, "classic").filter({ visible: true }).first().click();
  const beside = await opened;
  await shows(beside, "new");
  expect(new URL(beside.url()).pathname).toBe("/generator/");
  await expect(beside.getByRole("textbox", { name: "Text", exact: true })).toHaveValue("F");
  await shows(page, "classic");
  await expect(page.getByText("duck.png").first()).toBeVisible();
});

test("the icon of the classic design opens in the new one, and stays there as it is", async ({ page }) => {
  test.setTimeout(120_000);
  const faults = listen(page);
  /** What the classic design keeps, letter by letter. */
  const kept = async () => Object.fromEntries(Object.entries(await stored(page)).filter(([name]) => name.startsWith("local faviconforge:")));
  const letters = page.getByRole("textbox", { name: "Letters", exact: true });
  const text = page.getByRole("textbox", { name: "Text", exact: true });
  const name = page.getByRole("textbox", { name: "Site name" }).first();
  const undo = page.getByRole("button", { name: "Undo", exact: true });
  const classic = async () => {
    await open(page, "/generator/", "classic");
    await expect(letters).toBeVisible();
  };
  const fresh = async () => {
    await open(page, "/generator/", "new");
    await expect(text).toBeVisible();
    await expect(page.locator("html[data-loadout=ready]")).toBeAttached();
  };

  // Somebody who only looked around there has made no icon.
  await classic();
  await expect.poll(async () => Object.keys(await kept()).length).toBe(2);
  await fresh();
  await page.waitForTimeout(800);
  await expect(text).toHaveValue("F");
  await expect(undo).toBeDisabled();

  // Letters, colours, shape and name, by hand.
  await classic();
  await letters.fill("Q");
  await page.getByRole("radio", { name: "Solid" }).check();
  const colour = page.getByRole("textbox", { name: "Colour", exact: true });
  await colour.fill("#0a6c80");
  await colour.press("Enter");
  await page.getByRole("radio", { name: "Circle" }).first().check();
  await name.fill("Quiet Quarry");
  await expect.poll(async () => (await kept())["local faviconforge:webapp:v1"]).toContain("Quiet Quarry");
  const first = await kept();

  await fresh();
  await expect(text).toHaveValue("Q");
  await expect(name).toHaveValue("Quiet Quarry");
  await expect(page.getByRole("textbox", { name: "Background colour Hex value" }).first()).toHaveValue("#0a6c80");
  await expect(page.getByRole("radio", { name: "Circle" }).first()).toBeChecked();
  await expect(undo).toBeDisabled();
  await expect(page.getByText("Kept in this browser")).toBeVisible();
  expect(await kept()).toEqual(first);

  // Changed here: the classic design does not notice.
  await text.fill("Mine");
  await expect(undo).toBeEnabled();
  await page.waitForTimeout(1200);
  await classic();
  await expect(letters).toHaveValue("Q");
  await expect(name).toHaveValue("Quiet Quarry");
  expect(await kept()).toEqual(first);

  // Changed there as well: this design keeps its own and offers the other one, one step of undo away.
  await letters.fill("R");
  await expect.poll(async () => (await kept())["local faviconforge:design:v1"]).toContain('"text":"R"');
  await fresh();
  await expect(text).toHaveValue("Mine");
  await page.getByRole("button", { name: "Open that version" }).click();
  await expect(text).toHaveValue("R");
  await page.keyboard.press("Control+z");
  await expect(text).toHaveValue("Mine");
  await page.waitForTimeout(1200);
  await page.reload();
  await expect(text).toHaveValue("Mine");
  await page.waitForTimeout(800);
  await expect(page.getByRole("button", { name: "Open that version" })).toHaveCount(0);

  // An icon begun on the classic home page goes the same way.
  await open(page, "/generator/?emoji=🦊&bg=101820", "classic");
  await expect(page.getByRole("textbox", { name: "Emoji" })).toHaveValue("🦊");
  await fresh();
  await page.getByRole("button", { name: "Open that version" }).click();
  await expect(page.getByRole("textbox", { name: "Emoji" })).toHaveValue("🦊");

  // The button that deletes everything deletes both, because it says so, and Undo brings both back.
  const last = await kept();
  await open(page, "/privacy/", "new");
  await expect(page.getByText("The icon you made in the classic design")).toBeVisible();
  await page.getByRole("button", { name: "Delete the saved work" }).click();
  await expect(page.getByText("There is no work in this browser.")).toBeVisible();
  expect(await kept()).toEqual({});
  await page.locator("[data-kit]").getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("The icon you made in the classic design")).toBeVisible();
  expect(await kept()).toEqual(last);
  expect(faults).toEqual([]);
});
