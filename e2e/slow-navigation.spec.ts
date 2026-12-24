import { expect, test } from "@playwright/test";

test("a slow page change keeps the current page on screen", async ({ page }) => {
  const editorCode = "**/assets/editor-*.js";
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(editorCode, async (route) => {
    await released;
    await route.continue();
  });

  await page.goto("/");
  const heading = page.getByRole("heading", { level: 1 });
  const home = await heading.innerText();
  const requested = page.waitForRequest(editorCode);
  await page.locator('a[href="/editor"]').click();
  await requested;
  // By default, the router replaces the page with the pending component after one second.
  await page.waitForTimeout(2_000);
  await expect(heading).toHaveText(home);

  release();
  await expect(heading).not.toHaveText(home);
  await expect(page).toHaveURL("/editor");
});
