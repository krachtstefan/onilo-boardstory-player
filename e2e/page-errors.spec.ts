import { type Page, expect, test as base } from "@playwright/test";
import { exampleStory } from "../src/example-story";
import { pages, serveExample, videoReady } from "./pages";

/** Fails after the test if the page had an error. */
const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", ({ message }) => errors.push(message));
    await serveExample(page);
    await use(page);
    expect(errors).toEqual([]);
  },
});

// A retry would hide an error that depends on load timing.
test.describe.configure({ retries: 0 });

for (const { path, ready } of pages) {
  test(`${path} loads without page errors`, async ({ page }) => {
    await page.goto(path);
    await ready(page);
  });
}

test("the example can be edited and opened in the player without page errors", async ({ page }) => {
  await page.goto("/editor");
  await videoReady(page);
  const rows = page.getByRole("button", { name: /^Zu Abschnitt \d+ springen$/ });
  const add = page.getByRole("button", { name: "Neuer Abschnitt" });
  const marks = page
    .getByRole("slider", { name: "Zeitleiste" })
    .locator("[data-slot=section-mark]");
  await expect(rows).toHaveCount(46);
  // The first section starts at the beginning of the timeline and needs no mark.
  await expect(marks).toHaveCount(45);

  await page.getByRole("button", { name: "Abschnitt 2 entfernen" }).click();
  await expect(rows).toHaveCount(45);
  await expect(marks).toHaveCount(44);

  await page.getByRole("button", { name: "Zu Abschnitt 5 springen" }).click();
  for (const _ of Array(20).keys()) await page.getByRole("button", { name: "Bild vor" }).click();
  await add.click();
  await expect(rows).toHaveCount(46);
  await expect(marks).toHaveCount(45);

  const title = page.getByRole("textbox", { name: "Titel der Boardstory" });
  await title.fill("Unser Klima");
  await page.getByRole("button", { name: "Aktionen für alle Abschnitte" }).click();
  await page.getByRole("menuitem", { name: "Alle Abschnitte entfernen" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Entfernen" }).click();
  await expect(rows).toHaveCount(0);
  await expect(marks).toHaveCount(0);

  await page.getByRole("link", { name: "Im Player ansehen" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Unser Klima" })).toBeVisible();
  await videoReady(page);

  // Not with “Back”. Vidstack's default layout throws when it goes away, until #6 replaces it.
  await page.goto("/editor");
  const reset = page.getByRole("button", { name: "Beispiel zurücksetzen" });
  await reset.click();
  await page.getByRole("dialog").getByRole("button", { name: "Zurücksetzen" }).click();
  await expect(rows).toHaveCount(46);
  await expect(title).toHaveValue(exampleStory.title);
  await expect(reset).toBeEnabled();
  await expect(reset).toBeFocused();
});
