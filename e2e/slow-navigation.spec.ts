import { expect, test } from "@playwright/test";

test("the current page stays on screen until a slow page has loaded", async ({ page }) => {
  await page.goto("/");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText("Hör zu und lies selbst vor!");

  // From here on, the network holds back all further code.
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/*.js", async (route) => {
    await released;
    await route.continue();
  });
  const requested = page.waitForRequest("**/*.js");
  await page.getByRole("link", { name: "Boardstory vorbereiten" }).click();
  await requested;
  // By default, the router waits one second before it may replace the page with a loading state.
  await page.waitForTimeout(2_000);
  await expect(heading).toHaveText("Hör zu und lies selbst vor!");

  release();
  await expect(heading).toHaveText("Boardstory vorbereiten");
});
