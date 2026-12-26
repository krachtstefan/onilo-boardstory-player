import { type Page, expect, test } from "@playwright/test";
import { exampleStory } from "../src/example-story";
import { bufferStory, holdRequest, moveTo, openNewStory, video, videoReady } from "./pages";

const timeline = (page: Page) => page.getByRole("slider", { name: "Zeitleiste" });
/** What screen readers hear about the previewed section. */
const preview = (page: Page) => page.getByRole("status").filter({ hasText: "Vorschau" });
const button = (page: Page, name: RegExp) => page.getByRole("button", { name });

test("clicking the picture plays, pauses and resumes at the same spot", async ({ page }) => {
  await page.goto("/player");
  await videoReady(page);
  const picture = video(page);
  await moveTo(page, 33);
  await picture.click();
  await expect(picture).toHaveJSProperty("paused", false);
  await expect(button(page, /^Pause$/)).toBeVisible();
  await picture.click();
  await expect(picture).toHaveJSProperty("paused", true);
  const pausedAt = await picture.evaluate((v: HTMLVideoElement) => v.currentTime);
  expect(pausedAt).toBeGreaterThanOrEqual(33);
  await picture.click();
  await expect
    .poll(() => picture.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(pausedAt);
  await page.keyboard.press("Shift+ArrowRight");
  await expect(page.getByTitle("Woher kommt das Licht?")).toBeVisible();
  await expect(picture).toHaveJSProperty("paused", false);
});

test("arrows follow Vor and Zurück on the page, buttons and timeline", async ({ page }) => {
  await page.goto("/player");
  await videoReady(page);
  const picture = video(page);
  await page.keyboard.press("ArrowRight");
  await expect(picture).toHaveJSProperty("currentTime", 2.37);
  await button(page, /^Abspielen$/).press("ArrowRight");
  await expect(picture).toHaveJSProperty("currentTime", 3.3);
  await page.keyboard.press("ArrowLeft");
  await expect(picture).toHaveJSProperty("currentTime", 2.37);
  await moveTo(page, 46);
  const slider = timeline(page);
  await slider.press("ArrowLeft");
  await expect(picture).toHaveJSProperty("currentTime", 42.74);
  await slider.press("ArrowLeft");
  await expect(picture).toHaveJSProperty("currentTime", 41.87);
  await slider.press("Shift+ArrowLeft");
  await slider.press("ArrowRight");
  await expect(picture).toHaveJSProperty("currentTime", 42.74);
  await expect(preview(page)).toHaveCount(0);
  await expect(slider.locator("video")).toBeHidden();
  await expect(slider).toBeFocused();
  await expect(picture).toHaveJSProperty("paused", true);
});

test("Shift and arrows jump chapters away from the timeline and stop at either end", async ({
  page,
}) => {
  await page.goto("/player");
  await videoReady(page);
  const slider = timeline(page);
  const picture = video(page);
  await page.keyboard.press("Shift+ArrowRight");
  await expect(picture).toHaveJSProperty("currentTime", 33);
  await button(page, /^Abspielen$/).press("Shift+ArrowRight");
  await expect(picture).toHaveJSProperty("currentTime", 66.54);
  await slider.press("Shift+ArrowLeft");
  await expect(slider.getByText("Abschnitt 31")).toBeVisible();
  await slider.press("Escape");
  await moveTo(page, 95);
  await button(page, /^Vor zu/).press("Shift+ArrowLeft");
  await expect(picture).toHaveJSProperty("currentTime", 33);
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(picture).toHaveJSProperty("currentTime", 0);
  await button(page, /^Abspielen$/).press("Shift+ArrowLeft");
  await expect(picture).toHaveJSProperty("currentTime", 0);
  await moveTo(page, 137.54);
  await button(page, /^Abspielen$/).press("Shift+ArrowRight");
  await expect(picture).toHaveJSProperty("currentTime", 137.54);
  await expect(picture).toHaveJSProperty("paused", true);
});

test("at 200% zoom the picture and every key fit before and after entering fullscreen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto("/player");
  await videoReady(page);
  const fullscreen = button(page, /^Vollbild$/);
  for (const expanded of [false, true]) {
    if (expanded) {
      await fullscreen.click();
      await expect(fullscreen).toHaveAttribute("aria-pressed", "true");
    }
    await expect(video(page)).toBeInViewport({ ratio: 1 });
    expect((await video(page).boundingBox())?.height).toBeGreaterThan(120);
    for (const key of await page.getByRole("button").all()) {
      await expect(key).toBeInViewport({ ratio: 1 });
    }
    await timeline(page).press("Shift+ArrowRight");
    await expect(timeline(page).locator("video")).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
  }
});

test("Vor still reaches a chapter just before the title changes", async ({ page }) => {
  await page.goto("/player");
  await videoReady(page);
  for (const section of exampleStory.sections) {
    if (!section.title || !section.start) continue;
    await moveTo(page, section.start - 0.05);
    await expect(page.getByTitle(section.title)).toBeHidden();
    await button(page, /^Vor zu/).click();
    await expect(video(page)).toHaveJSProperty("currentTime", section.start);
    await expect(page.getByTitle(section.title)).toBeVisible();
  }
});

test("Vor can step through every reading screen while paused", async ({ page }) => {
  await page.goto("/player");
  await videoReady(page);
  for (const [index, section] of exampleStory.sections.entries()) {
    if (index === 0) continue;
    await page.getByRole("button", { name: `Vor zu Abschnitt ${index + 1}`, exact: true }).click();
    await videoReady(page);
    const time = await video(page).evaluate((element: HTMLVideoElement) => element.currentTime);
    expect(time).toBeCloseTo(section.start, 5);
  }
  await expect(button(page, /^Vor$/)).toBeDisabled();
  await expect(video(page)).toHaveJSProperty("paused", true);
});

test("a rejected play request offers a keyboard retry", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto("/player");
  await videoReady(page);
  await video(page).evaluate((element: HTMLVideoElement) => {
    const play = element.play.bind(element);
    element.play = () => {
      // Only the first play fails, so a shortcut would play behind the message if it got through.
      element.play = play;
      return Promise.reject(new DOMException("Playback failed", "NotSupportedError"));
    };
  });
  const play = button(page, /^Abspielen$/);
  await play.press("Enter");
  await expect(page.getByRole("alert")).toHaveText("Die Geschichte konnte nicht geladen werden.");
  await expect(play).toBeDisabled();
  const retry = button(page, /^Nochmal versuchen$/);
  await expect(retry).toBeInViewport({ ratio: 1 });
  await retry.press("k");
  await expect(video(page)).toHaveJSProperty("paused", true);
  await retry.press("Enter");
  await videoReady(page);
  await expect(play).toBeFocused();
  await play.press("Enter");
  await expect(video(page)).toHaveJSProperty("paused", false);
});

test("playing continues across a dense mark, a drag and keyboard seeking", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto("/player");
  await videoReady(page);
  const slider = timeline(page);
  await button(page, /^Abspielen$/).click();
  await expect(video(page)).toHaveJSProperty("paused", false);
  await slider.scrollIntoViewIfNeeded();
  const box = await slider.boundingBox();
  if (!box) throw new Error("Missing timeline");
  const x = (seconds: number) => box.x + (box.width * seconds) / 178.5;
  const y = box.y + box.height / 2;
  // The marks at 41.87 and 42.74 seconds are only two pixels apart.
  await page.mouse.click(Math.round(x(42.74)), y);
  await expect(slider).toHaveAttribute("aria-valuetext", /^Abschnitt 21 /);
  await expect(video(page)).toHaveJSProperty("paused", false);
  await page.mouse.move(x(60), y);
  await page.mouse.down();
  await page.mouse.move(x(103), y, { steps: 5 });
  await page.mouse.up();
  await expect(slider).toHaveAttribute("aria-valuetext", /^Abschnitt 49 /);
  await expect(video(page)).toHaveJSProperty("paused", false);
  await page.mouse.move(0, 0);
  await slider.press("Shift+ArrowLeft");
  await slider.press("Enter");
  await expect(slider).toHaveAttribute("aria-valuetext", /^Abschnitt 48 /);
  await expect(video(page)).toHaveJSProperty("paused", false);
  await slider.press("ArrowRight");
  await expect
    .poll(() => video(page).evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(103);
  await expect(video(page)).toHaveJSProperty("paused", false);
});

test("the built example accepts byte ranges", async ({ request }) => {
  const response = await request.get(exampleStory.videoUrl, {
    headers: { Range: "bytes=1000-1023" },
  });
  expect(response.status()).toBe(206);
  expect(response.headers()["content-type"]).toBe("video/mp4");
  expect(await response.body()).toHaveLength(24);
});

test("long titles stay readable to assistive technology and chapter changes leave the picture still", async ({
  page,
}) => {
  const title = "Eine sehr lange Geschichte ".repeat(3).trim();
  const chapter = "Ein ziemlich langer Kapitelname ".repeat(5).trim();
  await page.goto("/editor");
  await videoReady(page);
  const story = page.getByRole("textbox", { name: "Titel der Boardstory" });
  await story.fill(title);
  await story.press("Enter");
  await expect(page.getByText("Titel gespeichert.", { exact: true })).toBeAttached();
  const field = page.getByRole("textbox", { name: "Titel von Abschnitt 1", exact: true });
  await field.fill(chapter);
  await field.press("Enter");
  await expect(page.getByText("Titel von Abschnitt 1 gespeichert.")).toBeAttached();
  await page.goto("/player");
  await videoReady(page);
  for (const width of [1280, 640]) {
    await page.setViewportSize({ width, height: width === 640 ? 400 : 800 });
    await moveTo(page, 0);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByTitle(chapter)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const before = await video(page).boundingBox();
    await moveTo(page, 33);
    await expect(page.getByText("Licht aus!")).toBeVisible();
    expect(await video(page).boundingBox()).toEqual(before);
  }
});

test("a stall shows a delayed indicator and playback continues when the next bytes arrive", async ({
  page,
}) => {
  const resume = await bufferStory(page);
  const indicator = page.getByText("Die Geschichte lädt weiter …");
  await expect(indicator).toBeHidden();
  await expect(indicator).toBeVisible();
  resume();
  await expect(indicator).toBeHidden();
  await expect
    .poll(() => video(page).evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(100);
});

test("loading keeps the controls in place and a failed request can be retried by keyboard", async ({
  page,
}) => {
  const { release, released } = holdRequest();
  await page.route(exampleStory.videoUrl, async (route) => {
    await released;
    await route.abort();
  });
  await page.goto("/player", { waitUntil: "domcontentloaded" });
  await expect(page.getByText("Deine Geschichte wird geladen …")).toBeVisible();
  const play = button(page, /^Abspielen$/);
  await expect(play).toBeDisabled();
  await expect(button(page, /^Vor zu/)).toBeDisabled();
  await play.press("k");
  await expect(page.getByText("Deine Geschichte wird geladen …")).toBeVisible();
  await button(page, /^Vor zu/).press("Tab");
  await expect(button(page, /^Vorlesen und aufnehmen$/)).toBeFocused();
  const before = await play.boundingBox();
  release();
  await expect(page.getByRole("alert")).toHaveText("Die Geschichte konnte nicht geladen werden.");
  await page.unroute(exampleStory.videoUrl);
  await button(page, /^Nochmal versuchen$/).press("Enter");
  await videoReady(page);
  await expect(play).toBeFocused();
  await expect(play).toBeEnabled();
  expect(await play.boundingBox()).toEqual(before);
  await expect(page.getByRole("alert")).toBeHidden();
});

for (const speed of [1, 0.75]) {
  test(`Zurück uses three seconds of story time at ${speed}×, including fast presses`, async ({
    page,
  }) => {
    await page.goto("/player");
    await videoReady(page);
    if (speed === 0.75) {
      await button(page, /^Mehr/).click();
      await page.getByRole("radio", { name: "Langsamer" }).click();
      await page.keyboard.press("Escape");
    }
    await expect(video(page)).toHaveJSProperty("playbackRate", speed);
    const back = button(page, /^Zurück/);
    for (const [time, destination] of [
      [45.73, 41.87],
      [45.74, 42.74],
      [45.75, 42.74],
    ] as const) {
      await moveTo(page, time);
      await back.click();
      await expect(video(page)).toHaveJSProperty("currentTime", destination);
    }
    await moveTo(page, 46);
    await back.dblclick();
    await expect(video(page)).toHaveJSProperty("currentTime", 41.87);
    await expect(video(page)).toHaveJSProperty("paused", true);
    await button(page, /^Abspielen$/).click();
    await button(page, /^Vor zu/).click();
    await expect(video(page)).toHaveJSProperty("paused", false);
    await expect(timeline(page)).toHaveAttribute("aria-valuetext", /^Abschnitt 21 /);
  });
}

test("Shift and arrows preview sections without seeking, Escape cancels and Enter jumps", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto("/player");
  await videoReady(page);
  const slider = timeline(page);
  await moveTo(page, 31);
  await expect(slider).toHaveAttribute("aria-valuetext", /^Abschnitt 15 /);
  await slider.press("Shift+ArrowRight");
  await expect(slider).toHaveText("Abschnitt 16 0:33,00 Licht aus!", { useInnerText: true });
  await expect(preview(page)).toContainText(/Abschnitt 16.*33 Sekunden/);
  await expect(slider.locator("video")).toHaveJSProperty("currentTime", 33);
  await slider.press("Shift+ArrowRight");
  await slider.press("Shift+ArrowLeft");
  await slider.press("Escape");
  await expect(slider.locator("video")).toBeHidden();
  await expect(video(page)).toHaveJSProperty("currentTime", 31);
  await slider.press("Shift+ArrowRight");
  await slider.press("Enter");
  await expect(video(page)).toHaveJSProperty("currentTime", 33);
  await expect(video(page)).toHaveJSProperty("paused", true);
  await expect(slider).toBeFocused();
  await slider.press("ArrowRight");
  await expect
    .poll(() => video(page).evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(33);
  await slider.press("Tab");
  await expect(button(page, /^Zurück/)).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(640);
});

test("holding both preview arrows never seeks, even if Shift comes up first", async ({ page }) => {
  await page.goto("/player");
  await videoReady(page);
  const slider = timeline(page);
  await moveTo(page, 31);
  await slider.focus();
  await page.keyboard.down("Shift");
  await page.keyboard.down("ArrowRight");
  await expect(slider.getByText("Abschnitt 16")).toBeVisible();
  await page.keyboard.down("ArrowLeft");
  await expect(slider.getByText("Abschnitt 15")).toBeVisible();
  await page.keyboard.up("ArrowRight");
  await page.keyboard.up("Shift");
  await page.keyboard.up("ArrowLeft");
  await expect(video(page)).toHaveJSProperty("currentTime", 31);
});

test("tabbing to the timeline starts no preview, and an explicit preview keeps its own time", async ({
  page,
}) => {
  await page.goto("/player");
  await videoReady(page);
  await button(page, /^Abspielen$/).press("Enter");
  const slider = timeline(page);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(slider).toBeFocused();
  const thumbnail = slider.locator("video");
  await expect(thumbnail).toHaveCount(0);
  await moveTo(page, 31);
  await slider.press("Shift+ArrowRight");
  await expect(slider.getByText("0:33,00")).toBeVisible();
  await expect(thumbnail).toHaveJSProperty("currentTime", 33);
  await moveTo(page, 39);
  await expect(slider.getByText("0:33,00")).toBeVisible();
  await expect(thumbnail).toHaveJSProperty("currentTime", 33);
});

test("the last frame stays until a jump or Nochmal", async ({ page }) => {
  await page.goto("/player");
  await videoReady(page);
  const replay = button(page, /^Nochmal$/);
  await moveTo(page, 178);
  await button(page, /^Abspielen$/).click();
  await expect(replay).toBeVisible();
  await expect(video(page)).toHaveJSProperty("ended", true);
  await expect(button(page, /^Vor$/)).toBeDisabled();
  await button(page, /^Zurück/).click();
  await expect(video(page)).toHaveJSProperty("currentTime", 171.74);
  await expect(button(page, /^Abspielen$/)).toBeVisible();
  await expect(video(page)).toHaveJSProperty("paused", true);
  await timeline(page).press("End");
  await expect(replay).toBeVisible();
  await replay.press("Enter");
  await expect(video(page)).toHaveJSProperty("paused", false);
  await expect(timeline(page)).toHaveAttribute("aria-valuetext", /^Abschnitt 1 /);
});

test("speed, volume and mute follow the tab across reloads and story changes", async ({ page }) => {
  await page.goto("/player");
  await videoReady(page);
  await moveTo(page, 33);
  const more = button(page, /^Mehr/);
  await more.press("Enter");
  const normal = page.getByRole("radio", { name: "Normal" });
  await expect(normal).toBeChecked();
  await normal.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Langsamer" })).toBeChecked();
  await expect(video(page)).toHaveJSProperty("playbackRate", 0.75);
  await expect(video(page)).toHaveJSProperty("preservesPitch", true);
  await expect(video(page)).toHaveJSProperty("currentTime", 33);
  await expect(page.getByText("Licht aus!", { exact: true })).toBeVisible();
  const volume = page.getByRole("slider", { name: "Lautstärke" });
  await volume.press("ArrowLeft");
  await expect(video(page)).toHaveJSProperty("volume", 0.95);
  await expect(video(page)).toHaveJSProperty("currentTime", 33);
  await page.keyboard.press("Escape");
  await expect(more).toBeFocused();
  await button(page, /^Ton aus$/).click();
  await expect(video(page)).toHaveJSProperty("muted", true);
  await page.reload();
  for (const upload of [false, true]) {
    if (upload) {
      await page.goto("/editor");
      await openNewStory(page);
      await page.goto("/player");
    }
    await videoReady(page);
    await expect(video(page)).toHaveJSProperty("currentTime", 0);
    await expect(video(page)).toHaveJSProperty("playbackRate", 0.75);
    await expect(video(page)).toHaveJSProperty("volume", 0.95);
    await expect(video(page)).toHaveJSProperty("muted", true);
    await expect(more).toHaveAccessibleName(/Langsamer/);
  }
  await expect(button(page, /^Vor$/)).toBeDisabled();
  await expect(button(page, /^Zurück/)).toHaveAttribute(
    "title",
    "Diese Geschichte hat keine Abschnitte.",
  );
  await expect(timeline(page).locator("[data-slot=section-mark]")).toHaveCount(0);
  await timeline(page).press("ArrowRight");
  await expect
    .poll(() => video(page).evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0);
  await timeline(page).press("Home");
  await expect(video(page)).toHaveJSProperty("currentTime", 0);
  await timeline(page).click();
  await expect
    .poll(() => video(page).evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(2);
});

test("the player opens paused on the first frame and jumps to Ach! without recording", async ({
  page,
}) => {
  await page.goto("/player");
  await videoReady(page);
  await expect(page.getByText("Der Mond hat genug")).toBeVisible();
  await expect(video(page)).toHaveJSProperty("paused", true);
  await expect(video(page)).toHaveJSProperty("currentTime", 0);
  await expect(video(page)).toHaveJSProperty("muted", false);
  await expect(button(page, /^Zurück/)).toBeDisabled();
  await button(page, /^Vor zu Abschnitt 2$/).click();
  await expect(video(page)).toHaveJSProperty("currentTime", 2.37);
  await expect(timeline(page)).toHaveAttribute("aria-valuetext", /^Abschnitt 2 von 80/);
  await button(page, /^Vorlesen und aufnehmen$/).click();
  await expect(video(page)).toHaveJSProperty("paused", true);
  await expect(button(page, /^Abspielen$/)).toBeVisible();
  await button(page, /^Zurück/).click();
  await expect(video(page)).toHaveJSProperty("currentTime", 0);
  await page.getByRole("link", { name: "Startseite" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hör zu und lies selbst vor!");
});

test("the design console keeps the video and keyboard focus through a simulated recording", async ({
  page,
}) => {
  await page.goto("/design?screen=listening");
  await videoReady(page);
  const picture = await video(page).elementHandle();
  await button(page, /^Vorlesen und aufnehmen$/).press("Enter");
  const stop = button(page, /^Aufnahme stoppen$/);
  await expect(stop).toBeFocused();
  await expect
    .poll(() => video(page).evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0.1);
  await stop.press("Enter");
  await expect(button(page, /^Aufnahme anhören$/)).toBeFocused();
  expect(await picture?.evaluate((element) => element === document.querySelector("video"))).toBe(
    true,
  );
});

test("the picture and every key keep their place through recording and review at 200% zoom", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto("/design?screen=listening");
  await videoReady(page);
  const before = await video(page).boundingBox();
  const controls = page.getByRole("region", { name: "Steuerung" });
  const fits = async () => {
    expect(await video(page).boundingBox()).toEqual(before);
    for (const key of await controls.getByRole("button").all()) {
      await expect(key).toBeInViewport({ ratio: 1 });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(640);
  };
  await fits();
  await button(page, /^Vorlesen und aufnehmen$/).press("Enter");
  await expect(page.getByRole("timer")).toBeInViewport({ ratio: 1 });
  await fits();
  // A click on the picture only plays and pauses while listening.
  await video(page).click();
  await expect(video(page)).toHaveJSProperty("paused", false);
  await expect
    .poll(() => video(page).evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0.1);
  await button(page, /^Aufnahme stoppen$/).press("Enter");
  await expect(button(page, /^Aufnahme anhören$/)).toBeFocused();
  await fits();
});

test("a retry in the design console moves the focus once, not again after a recording", async ({
  page,
}) => {
  await page.route(exampleStory.videoUrl, (route) => route.abort());
  await page.goto("/design?screen=listening");
  await expect(page.getByRole("alert")).toHaveText("Die Geschichte konnte nicht geladen werden.");
  await page.unroute(exampleStory.videoUrl);
  await button(page, /^Nochmal versuchen$/).press("Enter");
  await videoReady(page);
  await expect(button(page, /^Abspielen$/)).toBeFocused();
  const record = button(page, /^Vorlesen und aufnehmen$/);
  await record.press("Enter");
  await expect
    .poll(() => video(page).evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0.1);
  await button(page, /^Aufnahme stoppen$/).press("Enter");
  await button(page, /^Löschen$/).press("Enter");
  await expect(record).toBeFocused();
});

test("an arrow held through a released Shift stays with the preview", async ({ page }) => {
  await page.goto("/player");
  await videoReady(page);
  await moveTo(page, 31);
  await timeline(page).focus();
  await page.keyboard.down("Shift");
  await page.keyboard.down("ArrowRight");
  await page.keyboard.up("Shift");
  // A second `down` repeats the key.
  await page.keyboard.down("ArrowRight");
  await page.keyboard.up("ArrowRight");
  await expect(timeline(page).getByText("Abschnitt 16")).toBeVisible();
  await expect(video(page)).toHaveJSProperty("currentTime", 31);
});
