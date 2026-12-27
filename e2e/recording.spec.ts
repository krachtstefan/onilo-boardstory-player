import { type Locator, type Page, expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { exampleStory } from "../src/example-story";
import { transactions } from "./database";
import { provideMicrophone } from "./microphone";
import {
  animationsDone,
  heading,
  limitStory,
  moveTo,
  openNewStory,
  openStoryList,
  video,
  videoReady,
} from "./pages";
import {
  button,
  record,
  recordAndStop,
  storyTime,
  submitAs,
  submitted,
  watchVoice,
} from "./recording";

const takeTimeline = (page: Page) =>
  page.getByRole("slider", { name: "Zeitleiste deiner Aufnahme" });

async function openPlayer(page: Page, microphone?: Parameters<typeof provideMicrophone>[1]) {
  await provideMicrophone(page, microphone);
  await page.goto("/player");
  await videoReady(page);
}

test("a child records, listens, submits and submits again", async ({ page }) => {
  await openPlayer(page, { permission: "prompt" });
  await moveTo(page, 33);
  await button(page, "Vorlesen und aufnehmen").click();
  await expect(page.getByRole("dialog", { name: "Darf Onilo dich hören?" })).toBeVisible();
  await expect(button(page, "Weiter")).toBeFocused();
  await button(page, "Weiter").click();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect.poll(() => storyTime(page)).toBeGreaterThan(35);
  await expect(video(page)).toHaveJSProperty("muted", true);
  await button(page, "Aufnahme stoppen").click();

  await expect(button(page, "Aufnahme anhören")).toBeFocused();
  expect(await page.evaluate(() => window.testMicrophone.live())).toBe(0);
  await expect(takeTimeline(page)).toHaveAttribute("aria-valuetext", /^0 Sekunden von [23] Sek/);
  await expect(page.getByTitle("Licht aus!")).toBeVisible();
  await expect.poll(() => storyTime(page)).toBe(33);
  await button(page, "Aufnahme anhören").click();
  await expect.poll(() => storyTime(page)).toBeGreaterThan(34);
  await expect(button(page, "Aufnahme anhören")).toBeVisible();
  // It stops where the take ended.
  expect(await storyTime(page)).toBeLessThan(37);

  await button(page, "Abgeben").click();
  await submitAs(page, "Hase", "Leni");
  await expect(page.getByText("Deine Aufnahme ist abgegeben.")).toBeVisible();
  await expect(button(page, "Vorlesen und aufnehmen")).toBeFocused();
  await expect.poll(() => storyTime(page)).toBe(33);
  await expect(video(page)).toHaveJSProperty("muted", false);
  await expect(video(page)).toHaveJSProperty("paused", true);

  await recordAndStop(page, 66.54);
  await button(page, "Abgeben").click();
  await expect(page.getByRole("dialog", { name: "Bist du Leni?" })).toBeVisible();
  await button(page, "Ja, abgeben").click();
  await expect(button(page, "Vorlesen und aufnehmen")).toBeVisible();

  const [first, second, ...others] = await submitted(page);
  expect(others).toEqual([]);
  expect(first).toMatchObject({ name: "Leni", animal: "rabbit", start: 33, speed: 1 });
  expect(second).toMatchObject({ name: "Leni", animal: "rabbit", start: 66.54 });
  for (const submission of [first, second]) {
    if (!submission) throw new Error("There is no submission");
    expect(submission.levels).toHaveLength(60);
    expect(Math.max(...submission.levels)).toBeGreaterThan(0.5);
    expect(submission.audioType).toContain("audio/");
    expect(submission.audible).toBe(true);
    // The voice is as long as its passage.
    expect(Math.abs(submission.seconds - (submission.end - submission.start))).toBeLessThan(0.3);
  }
});

async function slowDown(page: Page) {
  await button(page, /^Mehr/).click();
  await page.getByRole("radio", { name: "Langsamer" }).click();
  await page.keyboard.press("Escape");
}

test("at the slower speed, the timeline counts the time of the voice", async ({ page }) => {
  await openPlayer(page);
  await slowDown(page);
  await recordAndStop(page, 60, 3);
  await expect(video(page)).toHaveJSProperty("playbackRate", 0.75);
  const timeline = takeTimeline(page);
  const total = Number(await timeline.getAttribute("aria-valuemax"));
  expect(total).toBeGreaterThanOrEqual(4);
  await timeline.press("End");
  await expect.poll(() => storyTime(page)).toBeCloseTo(60 + total * 0.75, 1);
  await timeline.press("Home");
  await expect.poll(() => storyTime(page)).toBe(60);
  // One press moves five seconds or to the end.
  const box = await timeline.boundingBox();
  if (!box) throw new Error("There is no timeline");
  await timeline.click({ position: { x: box.width / 2, y: box.height / 2 } });
  await expect.poll(() => storyTime(page)).toBeCloseTo(60 + (total / 2) * 0.75, 0);
});

for (const speed of [1, 0.75]) {
  test(`at ${speed}× the voice stays with the video, also after a seek`, async ({ page }) => {
    await watchVoice(page);
    await openPlayer(page);
    if (speed === 0.75) await slowDown(page);
    await recordAndStop(page, 60, 5);
    await expect(video(page)).toHaveJSProperty("playbackRate", speed);
    await button(page, "Aufnahme anhören").click();
    /** How far the voice is from where the video is, in seconds. Undefined while it is paused. */
    const distance = () =>
      page.evaluate((rate) => {
        const picture = document.querySelector("video");
        const voice = window.testVoice;
        if (!picture || !voice || voice.paused) return undefined;
        return Math.abs((picture.currentTime - 60) / rate - voice.currentTime);
      }, speed);
    await expect.poll(distance).toBeLessThan(0.1);
    await expect.poll(() => storyTime(page)).toBeGreaterThan(62);
    expect(await distance()).toBeLessThan(0.12);
    await takeTimeline(page).press("Home");
    await expect.poll(() => storyTime(page)).toBeLessThan(61);
    await expect.poll(distance).toBeLessThan(0.1);
    await expect.poll(() => storyTime(page)).toBeGreaterThan(61);
    expect(await distance()).toBeLessThan(0.12);
    await button(page, "Pause").click();
    await expect.poll(distance).toBeUndefined();
  });
}

test("in review, sound and volume belong to the voice", async ({ page }) => {
  await openPlayer(page);
  await button(page, "Ton aus").click();
  await recordAndStop(page, 60);
  await expect(button(page, "Ton aus")).toHaveAttribute("aria-pressed", "false");
  await button(page, /^Mehr/).click();
  const volume = page.getByRole("slider", { name: "Lautstärke" });
  await expect(volume).toHaveAttribute("aria-valuetext", "100%");
  await volume.press("Home");
  await expect(volume).toHaveAttribute("aria-valuetext", "0%");
  await page.keyboard.press("Escape");
  await expect(button(page, "Ton aus")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Ton aus").click();
  await expect(button(page, "Ton aus")).toHaveAttribute("aria-pressed", "false");
  await expect(video(page)).toHaveJSProperty("muted", true);

  await button(page, "Löschen").click();
  await page.getByRole("dialog").getByRole("button", { name: "Löschen" }).click();
  await expect(button(page, "Vorlesen und aufnehmen")).toBeFocused();
  // The child was listening without sound before.
  await expect(button(page, "Ton aus")).toHaveAttribute("aria-pressed", "true");
  await expect(video(page)).toHaveJSProperty("volume", 1);
});

test("the headphone hint waits for “Mehr” and leaves the focus alone", async ({ page }) => {
  await openPlayer(page);
  await record(page, 60, 0.2);
  const hint = page.getByText("Mit Kopfhörern hört man nur deine Stimme.");
  await button(page, /^Mehr/).click();
  await expect(page.getByRole("radio", { name: "Langsamer" })).toBeDisabled();
  await page.getByRole("slider", { name: "Lautstärke" }).press("End");
  await expect(video(page)).toHaveJSProperty("muted", false);
  await expect(hint).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(hint).toBeVisible();
  await expect(button(page, /^Mehr/)).toBeFocused();
  await expect(hint).toBeHidden({ timeout: 6000 });
  await expect(page.getByRole("timer")).toBeVisible();
});

test("a silent microphone is reported and recovers", async ({ page }) => {
  await openPlayer(page, { volume: 0 });
  await record(page, 60, 0.2);
  const status = page.getByRole("region", { name: "Steuerung" });
  await expect(status.getByText("Ich höre dich nicht").first()).toBeVisible({ timeout: 8000 });
  await page.evaluate(() => window.testMicrophone.change({ volume: 0.02 }));
  await expect(status.getByText("Du nimmst auf").first()).toBeVisible();
});

test("a lost microphone ends the take and keeps it", async ({ page }) => {
  await openPlayer(page);
  await record(page, 60);
  await page.evaluate(() => window.testMicrophone.unplug());
  const reason = page.getByRole("dialog");
  await expect(reason).toContainText("weil das Mikrofon nicht mehr verbunden ist.");
  await expect(button(page, "Aufnahme stoppen")).toBeHidden();
  await expect(button(page, "Aufnahme anhören")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(reason).toBeHidden();
  await expect(button(page, "Abgeben")).toBeVisible();
});

test("a take waits for a part of the story that hasn't loaded", async ({ page }) => {
  await provideMicrophone(page);
  const release = await limitStory(page);
  await page.goto("/player", { waitUntil: "domcontentloaded" });
  await videoReady(page);
  await video(page).evaluate((element: HTMLVideoElement) => {
    element.currentTime = 60;
    // The media clock keeps running while the main thread is busy delivering "playing".
    // Delay only the first start: the retry must still record from exactly 60.
    element.addEventListener(
      "playing",
      () => {
        const end = performance.now() + 650;
        while (performance.now() < end) {
          /* simulate a long browser task */
        }
      },
      { once: true, capture: true },
    );
  });
  await button(page, "Vorlesen und aufnehmen").click();
  await expect(button(page, "Abbrechen")).toBeVisible();
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => window.testMicrophone.live())).toBe(1);
  await expect(video(page)).toHaveJSProperty("paused", true);
  await expect(page.getByText("Du nimmst auf")).toBeHidden();
  release();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect.poll(() => storyTime(page)).toBeGreaterThan(62);
  await button(page, "Aufnahme stoppen").click();
  await button(page, "Abgeben").click();
  await submitAs(page, "Hase", "Leni");
  const [submission] = await submitted(page);
  if (!submission) throw new Error("There is no submission");
  expect(submission.start).toBe(60);
  expect(Math.abs(submission.seconds - (submission.end - 60))).toBeLessThan(0.3);
});

test("a story that stops loading ends the take and keeps it", async ({ page }) => {
  await provideMicrophone(page);
  const connection = await page.context().newCDPSession(page);
  const limit = (bytesPerSecond: number) =>
    connection.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 0,
      downloadThroughput: bytesPerSecond,
      uploadThroughput: -1,
    });
  await connection.send("Network.enable");
  await page.goto("/player");
  // Just enough for this video, so Chrome can't load far ahead.
  await limit(400_000);
  await videoReady(page);
  await record(page, 100, 2);
  await limit(1);
  await expect(page.getByRole("dialog")).toContainText("weil die Geschichte nicht weiterlädt.", {
    timeout: 40_000,
  });
  await expect(button(page, "Abgeben")).toBeVisible();
});

test("a blocked microphone says so, and Escape goes back to the story", async ({ page }) => {
  await openPlayer(page, { permission: "denied", refusal: "NotAllowedError" });
  await moveTo(page, 60);
  await button(page, "Vorlesen und aufnehmen").press("Enter");
  await expect(page.getByRole("dialog", { name: "Das Mikrofon ist gesperrt." })).toBeVisible();
  await expect(button(page, "Nochmal versuchen")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(button(page, "Vorlesen und aufnehmen")).toBeFocused();
  await button(page, "Abspielen").click();
  await expect.poll(() => storyTime(page)).toBeGreaterThan(60.2);
  await expect(video(page)).toHaveJSProperty("muted", false);
});

test("the story waits for the countdown, and “Abbrechen” stops it", async ({ page }) => {
  await openPlayer(page);
  await moveTo(page, 60);
  await button(page, "Vorlesen und aufnehmen").click();
  const cancel = button(page, "Abbrechen");
  for (const count of ["3", "2", "1"]) {
    // oxlint-disable-next-line no-await-in-loop
    await expect(cancel).toContainText(count);
  }
  expect(await storyTime(page)).toBe(60);
  await expect(video(page)).toHaveJSProperty("paused", true);
  await cancel.click();
  await expect(button(page, "Vorlesen und aufnehmen")).toBeFocused();
  expect(await page.evaluate(() => window.testMicrophone.live())).toBe(0);
  await page.waitForTimeout(1200);
  expect(await storyTime(page)).toBe(60);
  await expect(page.getByRole("timer")).toBeHidden();
});

test("“Abbrechen” at the round button cancels the question instead of asking again", async ({
  page,
}) => {
  await openPlayer(page, { permission: "prompt" });
  await button(page, "Vorlesen und aufnehmen").click();
  await expect(button(page, "Weiter")).toBeVisible();
  await button(page, "Abbrechen").click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(button(page, "Vorlesen und aufnehmen")).toBeFocused();
});

/** In fullscreen, only what is inside the fullscreen element can be seen. */
const isShown = (locator: Locator) =>
  expect
    .poll(() => locator.evaluate((element) => document.fullscreenElement?.contains(element)))
    .toBe(true);

test("fullscreen shows the callout, the dialogs and the message", async ({ page }) => {
  await openPlayer(page, { permission: "prompt" });
  await button(page, "Vollbild").click();
  await expect(button(page, "Vollbild")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Vorlesen und aufnehmen").click();
  await isShown(page.getByRole("dialog", { name: "Darf Onilo dich hören?" }));
  await button(page, "Weiter").click();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect.poll(() => storyTime(page)).toBeGreaterThan(1.5);
  await button(page, "Aufnahme stoppen").click();
  await button(page, "Löschen").click();
  await isShown(page.getByRole("dialog", { name: "Aufnahme löschen?" }));
  await page.getByRole("dialog").getByRole("button", { name: "Abbrechen" }).click();
  await expect(
    page.getByRole("region", { name: "Steuerung" }).getByRole("button", { name: "Löschen" }),
  ).toBeFocused();
  await button(page, "Abgeben").click();
  await isShown(page.getByRole("dialog", { name: "Wer bist du?" }));
  await submitAs(page, "Fisch", "Emil");
  await isShown(page.getByText("Deine Aufnahme ist abgegeben."));
  await expect(button(page, "Vollbild")).toHaveAttribute("aria-pressed", "true");
});

test("the submit dialog scrolls in a small window", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await openPlayer(page);
  await recordAndStop(page, 60);
  await button(page, "Abgeben").click();
  const dialog = page.getByRole("dialog", { name: "Wer bist du?" });
  await animationsDone(page);
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await expect(dialog.getByRole("button", { name: "Abgeben" })).toBeInViewport({ ratio: 1 });
  const name = dialog.getByRole("textbox", { name: "Dein Name" });
  await expect(name).not.toBeInViewport();
  await name.scrollIntoViewIfNeeded();
  await expect(name).toBeInViewport({ ratio: 1 });
});

test("the picture and every key keep their place through recording and review at 200% zoom", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await openPlayer(page);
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
  await button(page, "Vorlesen und aufnehmen").press("Enter");
  await expect(page.getByRole("timer")).toBeInViewport({ ratio: 1 });
  await expect(button(page, "Aufnahme stoppen")).toBeFocused();
  await fits();
  // A click on the picture only plays and pauses while listening.
  await video(page).click();
  await expect(video(page)).toHaveJSProperty("paused", false);
  await expect.poll(() => storyTime(page)).toBeGreaterThan(1.2);
  await button(page, "Aufnahme stoppen").press("Enter");
  await expect(button(page, "Aufnahme anhören")).toBeFocused();
  await fits();
});

test("loading the video again moves the focus once, not again after a take", async ({ page }) => {
  await provideMicrophone(page);
  await page.route(exampleStory.videoUrl, (route) => route.abort());
  await page.goto("/player");
  await expect(page.getByRole("alert")).toHaveText("Die Geschichte konnte nicht geladen werden.");
  await page.unroute(exampleStory.videoUrl);
  await button(page, "Nochmal versuchen").press("Enter");
  await videoReady(page);
  await expect(button(page, "Abspielen")).toBeFocused();
  await button(page, "Vorlesen und aufnehmen").press("Enter");
  await expect(page.getByRole("timer")).toBeVisible();
  await expect.poll(() => storyTime(page)).toBeGreaterThan(1.2);
  await button(page, "Aufnahme stoppen").press("Enter");
  await button(page, "Löschen").press("Enter");
  await page.getByRole("dialog").getByRole("button", { name: "Löschen" }).press("Enter");
  await expect(button(page, "Vorlesen und aufnehmen")).toBeFocused();
});

test("a child can submit after the teacher deletes the upload in another tab", async ({
  page,
  context,
}) => {
  const editor = await context.newPage();
  await editor.goto("/editor");
  await openNewStory(editor);
  await openPlayer(page);
  await heading("Der Drache im Schulgarten")(page);
  await recordAndStop(page, 1);
  await button(editor, "Boardstory löschen").click();
  await editor.getByRole("dialog").getByRole("button", { name: "Löschen" }).click();
  await expect(button(editor, "Beispiel zurücksetzen")).toBeVisible();

  const transact = await transactions(editor);
  const storedVideos = () =>
    transact.evaluate(async (run) => {
      const rows = await run(["videos"], "readonly", (transaction) => {
        const all: IDBRequest<{ video: Blob }[]> = transaction.objectStore("videos").getAll();
        return all;
      });
      return Promise.all(
        rows.result.map(async (row) => Array.from(new Uint8Array(await row.video.arrayBuffer()))),
      );
    });
  expect(await storedVideos()).toEqual([]);
  await button(page, "Abgeben").click();
  await submitAs(page, "Hase", "Leni");
  await expect(page.getByText("Deine Aufnahme ist abgegeben.")).toBeVisible();
  await page.close();
  const videos = await storedVideos();
  expect(videos).toHaveLength(1);
  expect(Buffer.from(videos[0] ?? [])).toEqual(
    readFileSync(new URL("./fixtures/story.mp4", import.meta.url)),
  );
  await openStoryList(editor);
  await expect(editor.getByRole("option")).toHaveCount(1);
  await expect(editor.getByRole("option")).toContainText("Beispiel");
});

test("Back asks before a take is lost, and staying keeps an uploaded video running", async ({
  page,
}) => {
  await provideMicrophone(page);
  await page.goto("/editor");
  await openNewStory(page);
  await page.getByRole("link", { name: "Im Player ansehen" }).click();
  await heading("Der Drache im Schulgarten")(page);
  await videoReady(page);
  await recordAndStop(page, 1, 1.5);
  const source = await video(page).evaluate((element: HTMLVideoElement) => element.currentSrc);
  const question = page.getByRole("dialog", { name: "Deine Aufnahme ist noch nicht abgegeben." });
  await page.goBack();
  await expect(question).toContainText("Wenn du jetzt gehst, ist sie weg.");
  await question.getByRole("button", { name: "Hier bleiben" }).click();
  await expect(question).toBeHidden();
  await expect(page).toHaveURL(/\/player$/);
  expect(await video(page).evaluate((element: HTMLVideoElement) => element.currentSrc)).toBe(
    source,
  );
  await button(page, "Aufnahme anhören").click();
  await expect.poll(() => storyTime(page)).toBeGreaterThan(1.5);
  await page.goBack();
  await question.getByRole("button", { name: "Löschen und gehen" }).click();
  await heading("Boardstory vorbereiten")(page);
});

test("Back and Forward keep a take that can still be played and submitted", async ({ page }) => {
  await provideMicrophone(page);
  await page.goto("/");
  await page.getByRole("link", { name: exampleStory.title }).click();
  await videoReady(page);
  await recordAndStop(page, 60);
  const question = page.getByRole("dialog", { name: "Deine Aufnahme ist noch nicht abgegeben." });
  const warnings: string[] = [];
  page.on("dialog", async (dialog) => {
    warnings.push(dialog.type());
    await dialog.dismiss();
  });

  for (let step = 0; step < 3; step++) {
    await page.goBack();
    await expect(question).toBeVisible();
    await page.goForward();
    await expect(question).toBeHidden();
    await expect(page).toHaveURL(/\/player$/);
  }

  await page.goBack();
  await question.getByRole("button", { name: "Hier bleiben" }).click();
  await expect(question).toBeHidden();
  await expect(page).toHaveURL(/\/player$/);
  await button(page, "Aufnahme anhören").click();
  await expect.poll(() => storyTime(page)).toBeGreaterThan(61);
  await button(page, "Abgeben").click();
  await submitAs(page, "Hase", "Leni");
  await expect(page.getByText("Deine Aufnahme ist abgegeben.")).toBeVisible();
  expect(warnings).toEqual([]);
});

test("Back and Forward close the submit dialog and return the focus to its key", async ({
  page,
}) => {
  await provideMicrophone(page);
  await page.goto("/");
  await page.getByRole("link", { name: exampleStory.title }).click();
  await videoReady(page);
  await recordAndStop(page, 60);
  const question = page.getByRole("dialog", { name: "Deine Aufnahme ist noch nicht abgegeben." });
  const submitDialog = page.getByRole("dialog", { name: "Wer bist du?" });
  await button(page, "Abgeben").click();
  await expect(submitDialog).toBeVisible();
  await page.goBack();
  await expect(question).toBeVisible();
  await expect(submitDialog).toBeHidden();
  await page.goForward();
  await expect(question).toBeHidden();
  await animationsDone(page);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button(page, "Abgeben")).toBeFocused();
});

test("“Startseite” during a take stops it and asks", async ({ page }) => {
  await openPlayer(page);
  await record(page, 60);
  await page.getByRole("link", { name: "Startseite" }).click();
  const question = page.getByRole("dialog", { name: "Deine Aufnahme ist noch nicht abgegeben." });
  await expect(question.getByRole("button", { name: "Hier bleiben" })).toBeFocused();
  await expect(video(page)).toHaveJSProperty("paused", true);
  expect(await page.evaluate(() => window.testMicrophone.live())).toBe(0);
  await question.getByRole("button", { name: "Löschen und gehen" }).click();
  await heading("Hör zu und lies selbst vor!")(page);
});

test("a reload only warns while there is a take to lose", async ({ page }) => {
  await openPlayer(page);
  const warnings: string[] = [];
  page.on("dialog", (dialog) => {
    warnings.push(dialog.type());
    void dialog.accept();
  });
  await button(page, "Ton aus").click();
  await page.reload();
  await videoReady(page);
  expect(warnings).toEqual([]);
  await recordAndStop(page, 60);
  await page.reload();
  await videoReady(page);
  expect(warnings).toEqual(["beforeunload"]);
});
