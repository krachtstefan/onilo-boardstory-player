import { type Page, expect, test } from "@playwright/test";
import { serveExample, videoReady } from "./pages";

const time = (page: Page) =>
  page
    .locator("video")
    .first()
    .evaluate((video: HTMLVideoElement) => video.currentTime);

/** Opens a page and returns its timeline with a function from story time to pixels. */
async function openTimeline(page: Page, path: string) {
  await serveExample(page);
  await page.goto(path);
  await videoReady(page);
  const timeline = page.getByRole("slider", { name: "Zeitleiste" });
  await expect(timeline).not.toHaveAttribute("aria-disabled", "true");
  const { width, height } = (await timeline.boundingBox()) ?? { width: 0, height: 0 };
  const duration = await page
    .locator("video")
    .evaluate((video: HTMLVideoElement) => video.duration);
  const at = (seconds: number) => ({ x: (seconds / duration) * width, y: height / 2 });
  return { timeline, at };
}

test("a long title stays inside the timeline preview", async ({ page }) => {
  const { timeline, at } = await openTimeline(page, "/editor");
  const title = "Donaudampfschifffahrt".repeat(40);
  const field = page.getByRole("textbox", { name: "Titel von Abschnitt 9", exact: true });
  await field.fill(title);
  await field.press("Enter");
  await expect(page.getByText("Titel von Abschnitt 9 gespeichert.")).toBeAttached();
  await timeline.hover({ position: at(62) });
  const preview = timeline.getByText(title);
  await expect(preview).toBeVisible();
  expect(await preview.evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(196);
  expect((await preview.boundingBox())?.height).toBeLessThanOrEqual(66);
});

// The example has sections at 23, 34, 54, 62, 66, 79 and 91 seconds. A pixel is up to 0.8 seconds.
for (const path of ["/editor", "/design?screen=listening"]) {
  test(`${path}: a click beside a mark jumps to the exact start of its section`, async ({
    page,
  }) => {
    const { timeline, at } = await openTimeline(page, path);
    const mark = at(62);
    for (const x of [mark.x - 2, mark.x + 2]) {
      await timeline.click({ position: at(28) });
      await expect.poll(() => time(page)).toBeLessThan(30);
      await timeline.hover({ position: { ...mark, x } });
      // The preview is the only visible text in the timeline.
      await expect(timeline).toHaveText("Abschnitt 9 1:02,00 Treibhauseffekt", {
        useInnerText: true,
      });
      await timeline.click({ position: { ...mark, x } });
      await expect.poll(() => time(page)).toBe(62);
    }
  });

  test(`${path}: a click far from any mark and a drag onto one go where the pointer is`, async ({
    page,
  }) => {
    const { timeline, at } = await openTimeline(page, path);
    await timeline.click({ position: at(85) });
    await expect.poll(() => time(page)).toBeGreaterThan(84);
    expect(await time(page)).toBeLessThan(86);

    const box = await timeline.boundingBox();
    if (!box) throw new Error("The timeline is not on screen");
    const target = box.x + at(62).x + 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + at(100).x, y);
    await page.mouse.down();
    await page.mouse.move(target, y, { steps: 5 });
    await page.mouse.up();
    await expect.poll(() => time(page)).toBeLessThan(65);
    expect(await time(page)).toBeGreaterThan(62.5);
  });
}
