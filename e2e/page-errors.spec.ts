import { expect, test } from "@playwright/test";

// A retry would hide an error that depends on load timing.
test.describe.configure({ retries: 0 });

/** Every page, with the element that appears last. The player's code loads after the heading. */
const pages = [
  { path: "/", last: "h1" },
  { path: "/editor", last: "h1" },
  { path: "/player", last: "video" },
  { path: "/recordings", last: "h1" },
  { path: "/design", last: "video" },
];

for (const { path, last } of pages) {
  test(`${path} loads without page errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", ({ message }) => errors.push(message));
    await page.goto(path);
    await expect(page.locator(last).first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}
