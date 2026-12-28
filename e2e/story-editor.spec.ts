import { type Locator, type Page, expect, test } from "@playwright/test";
import { exampleStory } from "../src/example-story";
import {
  animationsDone,
  holdUploads,
  openNewStory,
  openStoryList,
  pickStory,
  storyPicker,
  uploadStory,
  videoReady,
} from "./pages";

const video = (page: Page) => page.locator("video");
const time = (page: Page) =>
  video(page).evaluate((element: HTMLVideoElement) => element.currentTime);
const paused = (page: Page) => video(page).evaluate((element: HTMLVideoElement) => element.paused);

const sectionTime = (page: Page, number: number) =>
  page.getByRole("textbox", { name: `Beginn von Abschnitt ${number}`, exact: true });
const sectionTitle = (page: Page, number: number) =>
  page.getByRole("textbox", { name: `Titel von Abschnitt ${number}`, exact: true });

/** Measured from the top of the page, because a small window scrolls to a field that gets the focus. */
const boxesOf = (locators: Locator[]) =>
  Promise.all(
    locators.map((locator) =>
      locator.evaluate((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x: x + window.scrollX, y: y + window.scrollY, width, height };
      }),
    ),
  );

test("a teacher uploads a video, divides it and opens it in the player", async ({ page }) => {
  await page.goto("/editor");
  await uploadStory(page);
  const title = page.getByRole("textbox", { name: "Titel der Boardstory" });
  await expect(title).toBeFocused();
  // The text is selected, so typing replaces the file name.
  await page.keyboard.type("Der Drache");
  await page.keyboard.press("Enter");
  await expect(storyPicker(page)).toHaveText("Der Drache");

  // Steps do nothing until the video has loaded.
  await videoReady(page);
  await page.getByRole("button", { name: "Bild vor" }).click();
  for (let frame = 1; frame < 20; frame += 1) await page.keyboard.press(".");
  // Chrome can get stuck when a step returns to a picture it is still loading.
  await videoReady(page);
  await page.keyboard.press(",");
  await expect(page.getByText("0:00,76")).toBeVisible();
  await page.getByRole("button", { name: "Neuer Abschnitt" }).click();
  await expect(sectionTime(page, 2)).toHaveValue("0:00,76");
  await expect(page.getByRole("status").getByText("Abschnitt 2 beginnt")).toBeAttached();

  // The last second, where Vidstack would jump to the end.
  await sectionTime(page, 2).fill("0:04,90");
  await page.keyboard.press("Enter");
  await expect.poll(() => time(page)).toBe(4.9);
  await expect(page.getByText("0:04,90", { exact: true })).toBeVisible();
  await sectionTitle(page, 2).fill("Auf Wiedersehen!");
  await sectionTitle(page, 2).blur();
  await page.waitForTimeout(500);
  expect(await time(page)).toBe(4.9);
  expect(await paused(page)).toBe(true);

  await page.reload();
  await expect(title).toHaveValue("Der Drache");
  await expect(sectionTime(page, 2)).toHaveValue("0:04,90");
  await expect(sectionTitle(page, 2)).toHaveValue("Auf Wiedersehen!");

  await page.goto("/");
  const card = page.getByRole("link", { name: /^Der Drache/ });
  // The video turns from red to green before the still, which is a tenth in.
  const pixel = await card.getByRole("presentation").evaluate(async (still: HTMLImageElement) => {
    await still.decode();
    const context = document.createElement("canvas").getContext("2d");
    context?.drawImage(still, 0, 0);
    return [...(context?.getImageData(5, 5, 1, 1).data ?? [])];
  });
  expect(pixel[0]).toBeLessThan(40);
  expect(pixel[1]).toBeGreaterThan(90);

  await card.click();
  await expect(page.getByRole("heading", { level: 1, name: "Der Drache" })).toBeVisible();
  await videoReady(page);
  expect(await video(page).evaluate((element: HTMLVideoElement) => element.duration)).toBe(5.4);
  await expect(page.getByText("Abschnitt 1 von 2")).toBeVisible();
  await page.getByRole("button", { name: "Vor zu Abschnitt 2" }).click();
  await expect(page.getByText("Auf Wiedersehen!")).toBeVisible();
  // Going back before the jump has finished can freeze Chrome (#45).
  await videoReady(page);
  await page.getByRole("button", { name: "Zurück zu Abschnitt 1" }).click();
  await expect.poll(() => time(page)).toBe(0);
  await page.getByRole("button", { name: "Abspielen" }).click();
  await expect.poll(() => time(page)).toBeGreaterThan(0.5);
});

test("the controls above the player share one line and never change places", async ({ page }) => {
  const resetOrDelete = page.getByRole("button", {
    name: /^(Beispiel zurücksetzen|Boardstory löschen)$/,
  });
  const upload = page.getByRole("button", { name: /^(Video hochladen|Wird geprüft …)$/ });
  const controls = [
    storyPicker(page),
    page.getByRole("link", { name: "Im Player ansehen" }),
    resetOrDelete,
    upload,
  ];
  const withContent = [
    ...controls,
    page.getByRole("region", { name: "Wiedergabe" }),
    page.getByRole("textbox", { name: "Titel der Boardstory" }),
  ];
  const title = "Der kleine Drache und die lange Reise zum Regenbogen am Meer";
  const wrongFile = page.getByText(/^Wählen Sie eine MP4-Datei/);
  for (const { width, height, lines } of [
    { width: 1920, height: 1080, lines: 1 },
    { width: 1280, height: 800, lines: 1 },
    // Too narrow for one line.
    { width: 640, height: 400, lines: 2 },
  ]) {
    await test.step(`${width} × ${height}`, async () => {
      await page.setViewportSize({ width, height });
      await page.goto("/editor");
      await pickStory(page, `${exampleStory.title} (Beispiel)`);
      await expect(resetOrDelete).toHaveText("Zurücksetzen");
      await videoReady(page);
      const before = await boxesOf(withContent);
      const row = before.slice(0, controls.length);
      expect(new Set(row.map((box) => `${box.y} ${box.height}`)).size).toBe(lines);

      const release = await holdUploads(page);
      await uploadStory(page, `${title}.mp4`);
      await expect(upload).toBeDisabled();
      expect(await boxesOf(withContent)).toEqual(before);
      await expect(upload).toHaveAccessibleName("Wird geprüft …");
      await expect(upload).toHaveText("Wird geprüft …", { useInnerText: true });
      await release();
      await expect(storyPicker(page)).toHaveText(title);
      await expect(upload).toBeEnabled();
      await expect(upload).toHaveAccessibleName("Video hochladen");
      await expect(upload).toHaveText("Video hochladen", { useInnerText: true });
      await videoReady(page);
      expect(await boxesOf(withContent)).toEqual(before);

      // Hold the failing upload at the narrowest size to check focus and motion.
      const finishFailure = width === 640 ? await holdUploads(page) : undefined;
      if (finishFailure) await upload.focus();
      await uploadStory(page, "Der Drache.mp4", Buffer.from("not a video"));
      if (finishFailure) {
        await expect(upload).toBeDisabled();
        await expect(upload).toBeFocused();
        const icon = upload.locator("svg");
        await expect(icon).toHaveCSS("animation-name", "spin");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await expect(icon).toHaveCSS("animation-name", "none");
        await finishFailure();
      }
      await expect(wrongFile).toBeVisible();
      await expect(upload).toBeEnabled();
      if (finishFailure) await expect(upload).toBeFocused();
      expect(await boxesOf(controls)).toEqual(row);
    });
  }
});

test("the control for the story has one width per window, whatever title it shows", async ({
  page,
}) => {
  const example = `${exampleStory.title} (Beispiel)`;
  const short = "Ole";
  const long = "Der kleine Drache und die lange Reise zum Regenbogen am Meer, ".padEnd(100, "wo ");
  await page.goto("/editor");
  for (const title of [short, long]) {
    await uploadStory(page, `${title}.mp4`);
    await expect(storyPicker(page)).toHaveText(title);
  }
  const neighbors = [
    page.getByRole("link", { name: "Im Player ansehen" }),
    page.getByRole("button", { name: /^(Beispiel zurücksetzen|Boardstory löschen)$/ }),
    page.getByRole("button", { name: "Video hochladen" }),
  ];
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1024, 768],
    [640, 800],
  ] as const) {
    await test.step(`${width} × ${height}`, async () => {
      await page.setViewportSize({ width, height });
      const boxes = async (title: string) => {
        await pickStory(page, title);
        return Promise.all(
          [storyPicker(page), ...neighbors].map((control) => control.boundingBox()),
        );
      };
      const before = await boxes(short);
      expect(await boxes(long)).toEqual(before);
      const text = storyPicker(page).getByText(long);
      const isCut = await text.evaluate((span) => span.scrollWidth > span.clientWidth);
      expect(isCut).toBe(true);
      expect(await boxes(example)).toEqual(before);

      await openStoryList(page);
      await page.keyboard.type("Drache");
      await expect(page.getByRole("option")).toHaveCount(1);
      await animationsDone(page);
      expect(await storyPicker(page).boundingBox()).toEqual(before[0]);
      const list = await page.locator("[data-slot=combobox-content]").boundingBox();
      expect(list?.width).toBeCloseTo(before[0]?.width ?? 0, 0);
      await page.keyboard.press("Escape");
    });
  }
});

test("a teacher finds and opens a story with the keyboard alone", async ({ page }) => {
  await page.goto("/editor");
  for (const title of ["Ole", "Der Drache"]) {
    await uploadStory(page, `${title}.mp4`);
    await expect(storyPicker(page)).toHaveText(title);
  }
  const title = page.getByRole("textbox", { name: "Titel der Boardstory" });
  await expect(title).toBeFocused();
  await storyPicker(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("combobox", { name: "Boardstory suchen" })).toBeFocused();
  await page.keyboard.type("ol");
  await page.keyboard.press("Enter");
  await expect(title).toHaveValue("Ole");
  await expect(storyPicker(page)).toBeFocused();

  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { name: "Ole", selected: true })).toBeVisible();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
  await expect(storyPicker(page)).toBeFocused();
  await expect(storyPicker(page)).toHaveText("Ole");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Im Player ansehen" })).toBeFocused();
});

test("an upload goes on while the teacher is on another page", async ({ page }) => {
  await page.goto("/editor");
  const release = await holdUploads(page);
  await uploadStory(page);
  const recordings = page.getByRole("link", { name: "Aufnahmen" });
  const editor = page.getByRole("link", { name: "Boardstory vorbereiten" });
  await recordings.click();
  await editor.click();
  await expect(page.getByRole("button", { name: "Wird geprüft …" })).toBeDisabled();
  await recordings.click();
  await release();
  await editor.click();
  const title = page.getByRole("textbox", { name: "Titel der Boardstory" });
  await expect(title).toBeFocused();
  expect(await page.evaluate(() => getSelection()?.toString())).toBe("Der Drache im Schulgarten");
});

test("adding a section leaves playback and focus alone", async ({ page }) => {
  await page.goto("/editor");
  await openNewStory(page);
  await page.getByRole("button", { name: "Abspielen" }).click();
  await expect.poll(() => time(page)).toBeGreaterThan(1);
  const add = page.getByRole("button", { name: "Neuer Abschnitt" });
  await add.focus();
  await page.keyboard.press("Enter");
  await expect(sectionTime(page, 2)).toBeVisible();
  await expect(add).toBeFocused();
  expect(await paused(page)).toBe(false);
});

test("the editor says so when the example's video can't be loaded", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", ({ message }) => errors.push(message));
  await page.route(exampleStory.videoUrl, (route) => route.abort());
  await page.goto("/editor");
  await expect(page.getByText(/^Das Video konnte nicht geladen werden\./)).toBeVisible();
  await expect(page.getByRole("button", { name: "Neuer Abschnitt" })).toBeDisabled();
  await page.getByRole("button", { name: "Bild vor" }).click();
  await page.keyboard.press(",");
  expect(errors).toEqual([]);
});

test("a full disk keeps the active story", async ({ page }) => {
  await page.goto("/editor");
  const browser = await page.context().newCDPSession(page);
  const { origin } = new URL(page.url());
  await browser.send("Storage.overrideQuotaForOrigin", { origin, quotaSize: 1 });
  await uploadStory(page);
  await expect(page.getByText(/^Das Video konnte nicht gespeichert werden\./)).toBeVisible();
  await openStoryList(page);
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await browser.send("Storage.overrideQuotaForOrigin", { origin });
  await uploadStory(page);
  await expect(storyPicker(page)).toHaveText("Der Drache im Schulgarten");
});

test("a first visit to the player skips the packages for the editor", async ({ page }) => {
  // Names that survive minification: Zod, TanStack Form and Base UI's Combobox.
  const packages = ["ZodError", "canSubmitWhenInvalid", "inputInsidePopup"];
  const scripts: Promise<string>[] = [];
  page.on("response", (response) => {
    // The second page already has some scripts, and the answer to those (304) has no body.
    if (response.request().resourceType() === "script" && response.status() === 200) {
      scripts.push(response.text());
    }
  });
  const loaded = async () => {
    const code = (await Promise.all(scripts)).join("\n");
    return packages.filter((name) => code.includes(name));
  };
  await page.goto("/player");
  await videoReady(page);
  await page.waitForLoadState("networkidle");
  expect(await loaded()).toEqual([]);

  await page.goto("/editor");
  await expect(sectionTitle(page, 1)).toBeVisible();
  expect(await loaded()).toEqual(packages);
});
