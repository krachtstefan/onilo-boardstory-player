import { type Page, expect, test } from "@playwright/test";
import { serveExample, videoReady } from "./pages";

// From 1024px on the list scrolls, below that the page does.
const sizes = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 640, height: 400 },
];

const header = (page: Page) => page.getByText("Nr.", { exact: true }).locator("..");
const help = (page: Page) => page.getByRole("button", { name: "Wozu ein Titel?" });
const explanation = (page: Page) => page.getByRole("dialog", { name: "Wozu ein Titel?" });
const jump = (page: Page, number: number) =>
  page.getByRole("button", { name: `Zu Abschnitt ${number} springen`, exact: true });

/** Pixels between the header and an element below it. Negative if the header covers the element. */
async function distanceToHeader(page: Page, element = page.locator(":focus")) {
  const [above, below] = await Promise.all([header(page).boundingBox(), element.boundingBox()]);
  return above && below ? below.y - (above.y + above.height) : NaN;
}

test.beforeEach(async ({ page }) => {
  await serveExample(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

for (const size of sizes) {
  test.describe(`${size.width} × ${size.height}`, () => {
    test.use({ viewport: size });

    test.beforeEach(async ({ page }) => {
      await page.goto("/editor");
      await videoReady(page);
    });

    test("the header stays in view, and no row shows through", async ({ page }) => {
      await jump(page, 30).scrollIntoViewIfNeeded();
      await expect(header(page)).toBeInViewport({ ratio: 1 });
      const covering = await header(page).evaluate((element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        const found = new Set<string>();
        for (let x = Math.ceil(left); x < right; x += 4) {
          for (let y = Math.ceil(top); y < bottom; y += 4) {
            const hit = document.elementFromPoint(x, y);
            if (!element.contains(hit)) found.add(hit?.outerHTML.slice(0, 80) ?? "nothing");
          }
        }
        return [...found];
      });
      expect(covering).toEqual([]);
    });

    test("going back with Shift+Tab never leads behind the header", async ({ page }) => {
      await page.getByRole("button", { name: "Abschnitt 30 entfernen" }).focus();
      const distances: number[] = [];
      while (!(await jump(page, 1).evaluate((button) => button === document.activeElement))) {
        await page.keyboard.press("Shift+Tab");
        distances.push(await distanceToHeader(page));
      }
      // Four stops in each row, except for the first one with its fixed start.
      expect(distances).toHaveLength(29 * 4 + 1);
      // The focus ring needs five pixels.
      expect(Math.min(...distances)).toBeGreaterThanOrEqual(5);
    });

    test("the explanation of titles opens under the mouse and stays in reach", async ({ page }) => {
      await help(page).hover();
      await expect(explanation(page)).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("Escape");
      await expect(explanation(page)).toBeHidden();

      await page.mouse.move(0, 0);
      await help(page).hover();
      await expect(explanation(page)).toBeVisible();
      const box = await explanation(page).boundingBox();
      if (!box) throw new Error("The explanation has no box");
      await page.mouse.move(box.x + 10, box.y + box.height / 2, { steps: 20 });
      // Long enough to close, if the way there counted as leaving.
      await page.waitForTimeout(500);
      await expect(explanation(page)).toBeVisible();
      await page.mouse.move(0, 0, { steps: 20 });
      await expect(explanation(page)).toBeHidden();
    });

    test("the explanation of titles opens with the keyboard", async ({ page }) => {
      await help(page).focus();
      await page.keyboard.press("Enter");
      await expect(explanation(page)).toBeFocused();
      await expect(explanation(page)).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("Escape");
      await expect(explanation(page)).toBeHidden();
      await expect(help(page)).toBeFocused();

      await page.keyboard.press("Space");
      await expect(explanation(page)).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(jump(page, 1)).toBeFocused();
      await expect(explanation(page)).toBeHidden();
    });
  });
}

test.describe("on a touchscreen", () => {
  test.use({ hasTouch: true });

  test("the explanation of titles opens and closes with a tap", async ({ page }) => {
    await page.goto("/editor");
    await videoReady(page);
    await help(page).tap();
    await expect(explanation(page)).toBeVisible();
    await page.getByRole("heading", { name: "Abschnitte" }).tap();
    await expect(explanation(page)).toBeHidden();
  });
});

test("the list scrolls back to the current section without hiding it behind the header", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/editor");
  await videoReady(page);
  const video = page.locator("video");
  const goTo = (time: number) =>
    video.evaluate((element: HTMLVideoElement, seconds) => {
      element.currentTime = seconds;
    }, time);
  const current = page.locator("li[aria-current=true]").filter({ has: page.getByRole("textbox") });
  await goTo(325);
  await expect(current).toContainText("46");
  await expect(current).toBeInViewport({ ratio: 1 });
  // Row by row, so that each one comes in from above.
  for (const [number, time] of [
    [30, 206],
    [29, 202],
    [28, 195],
    [1, 2],
  ] as const) {
    await goTo(time);
    await expect(current.getByRole("button").first()).toHaveText(String(number));
    await expect.poll(() => distanceToHeader(page, current)).toBeGreaterThanOrEqual(0);
    await expect(current).toBeInViewport({ ratio: 1 });
  }
  // The button in the header is in the list, but nobody is working in a row.
  await help(page).focus();
  await goTo(325);
  await expect(current).toContainText("46");
  await expect(current).toBeInViewport({ ratio: 1 });
});

test("nothing in a row moves when it gets its first title", async ({ page }) => {
  await page.goto("/editor");
  await videoReady(page);
  const row = page.getByRole("listitem").filter({ has: jump(page, 2) });
  const boxes = () =>
    row.evaluate((element) => {
      return [element, ...element.querySelectorAll("button, input")].map((control) => {
        const { x, y, width, height } = control.getBoundingClientRect();
        return [x, y, width, height];
      });
    });
  const before = await boxes();
  await page.getByRole("textbox", { name: "Titel von Abschnitt 2", exact: true }).fill("Anfang");
  await expect(row.locator("[data-slot=title-mark]")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(row.locator("[data-slot=title-mark]")).toBeVisible();
  expect(await boxes()).toEqual(before);
});
