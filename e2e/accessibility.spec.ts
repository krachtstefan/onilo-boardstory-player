import { AxeBuilder } from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";

// The last size is what 200% zoom leaves of a 1280 × 800 window.
const sizes = [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 1024, height: 768 },
  { width: 640, height: 400 },
];

const heading = (name: string | RegExp) => (page: Page) =>
  expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

const videoReady = (page: Page) =>
  page.waitForFunction(() => {
    const video = document.querySelector("video");
    return video && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !video.seeking;
  });

/** Every page and state to check. `ready` brings the page there and waits until it shows. */
const states: { name: string; path: string; ready: (page: Page) => Promise<unknown> }[] = [
  { name: "home", path: "/", ready: heading(/./) },
  { name: "editor", path: "/editor", ready: heading(/./) },
  { name: "recordings", path: "/recordings", ready: heading(/./) },
  { name: "player", path: "/player", ready: videoReady },
  {
    name: "unknown address",
    path: "/gibt-es-nicht",
    ready: heading("Diese Seite gibt es nicht."),
  },
  { name: "listening", path: "/design?screen=listening", ready: videoReady },
  {
    name: "listening with “Mehr” open",
    path: "/design?screen=listening",
    ready: async (page) => {
      await videoReady(page);
      await page.getByRole("button", { name: /^Mehr/ }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
    },
  },
  { name: "recording", path: "/design?screen=recording", ready: videoReady },
  { name: "review", path: "/design?screen=review", ready: videoReady },
  { name: "dashboard", path: "/design?screen=dashboard", ready: heading("Aufnahmen") },
  { name: "assessment", path: "/design?screen=assessment", ready: videoReady },
  {
    name: "assessment saved without a level",
    path: "/design?screen=dashboard",
    ready: async (page) => {
      await page
        .getByRole("button", { name: /Aufnahme von Emil/ })
        .first()
        .click();
      await page.getByRole("button", { name: "Bewertung speichern" }).click();
      await expect(page.getByRole("alert")).toBeVisible();
    },
  },
  {
    name: "design system",
    path: "/design?screen=design-system",
    ready: heading("Designsystem"),
  },
  {
    name: "design system with the example dialog open",
    path: "/design?screen=design-system",
    ready: async (page) => {
      await page.getByRole("button", { name: "Dialog öffnen" }).click();
      await expect(page.getByRole("dialog", { name: "Beispiel" })).toBeVisible();
    },
  },
];

for (const { name, path, ready } of states) {
  test(`${name} has no axe violations`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const viewport of sizes) {
      await test.step(`${viewport.width} × ${viewport.height}`, async () => {
        await page.setViewportSize(viewport);
        await page.goto(path);
        await ready(page);
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
          .analyze();
        const found = violations.map(({ help, nodes }) => ({
          help,
          elements: nodes.map(({ target }) => target.join(" ")),
        }));
        expect.soft(found).toEqual([]);
      });
    }
  });
}
