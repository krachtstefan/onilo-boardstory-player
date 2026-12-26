import { type Locator, type Page, expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { exampleStory } from "../src/example-story";
import { databaseName } from "../src/test/lose-videos";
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

declare global {
  interface Window {
    /** The last voice the page has played. */
    testVoice?: HTMLAudioElement;
  }
}

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const storyTime = (page: Page) =>
  video(page).evaluate((element: HTMLVideoElement) => element.currentTime);
const takeTimeline = (page: Page) =>
  page.getByRole("slider", { name: "Zeitleiste deiner Aufnahme" });

async function openPlayer(page: Page, microphone?: Parameters<typeof provideMicrophone>[1]) {
  await provideMicrophone(page, microphone);
  await page.goto("/player");
  await videoReady(page);
}

/** Records from `start` until the story has moved on by `seconds`. */
async function record(page: Page, start: number, seconds = 1.5) {
  await moveTo(page, start);
  await button(page, "Vorlesen und aufnehmen").click();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect
    .poll(() => storyTime(page), { timeout: (seconds + 5) * 1000 })
    .toBeGreaterThan(start + seconds);
}

async function recordAndStop(page: Page, start: number, seconds?: number) {
  await record(page, start, seconds);
  await button(page, "Aufnahme stoppen").click();
  await expect(button(page, "Aufnahme anhören")).toBeVisible();
}

async function submitAs(page: Page, animal: string, name: string) {
  const dialog = page.getByRole("dialog", { name: "Wer bist du?" });
  await dialog.getByText(animal, { exact: true }).click();
  await dialog.getByRole("textbox", { name: "Dein Name" }).fill(name);
  await dialog.getByRole("button", { name: "Abgeben" }).click();
  await expect(dialog).toBeHidden();
}

/** Every submission in this browser, with the length of its decoded audio in seconds. */
const submitted = (page: Page) =>
  page.evaluate(async (name) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name);
      request.addEventListener("success", () => resolve(request.result));
      request.addEventListener("error", () => reject(request.error));
    });
    const all = <Row>(table: string) =>
      new Promise<Row[]>((resolve, reject) => {
        const request = database.transaction(table).objectStore(table).getAll();
        request.addEventListener("success", () => resolve(request.result));
        request.addEventListener("error", () => reject(request.error));
      });
    type Submission = { id: string; name: string; animal: string; createdAt: number } & {
      start: number;
      end: number;
      speed: number;
      passageLabel: string;
      levels: number[];
      audioType: string;
    };
    const submissions = await all<Submission>("submissions");
    const recordings = await all<{ id: string; audio: Blob }>("recordings");
    database.close();
    const context = new AudioContext();
    const withAudio = submissions.map(async (submission) => {
      const recording = recordings.find(({ id }) => id === submission.id);
      const data = await recording?.audio.arrayBuffer();
      const seconds = data ? (await context.decodeAudioData(data)).duration : 0;
      return { ...submission, seconds };
    });
    return (await Promise.all(withAudio)).toSorted((a, b) => a.createdAt - b.createdAt);
  }, databaseName);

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
    // The voice is as long as its passage.
    expect(Math.abs(submission.seconds - (submission.end - submission.start))).toBeLessThan(0.3);
  }
});

test("at the slower speed, the timeline counts the time of the voice", async ({ page }) => {
  await openPlayer(page);
  await button(page, /^Mehr/).click();
  await page.getByRole("radio", { name: "Langsamer" }).click();
  await page.keyboard.press("Escape");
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

test("the voice stays with the video, also after a seek", async ({ page }) => {
  await page.addInitScript(() => {
    const NativeAudio = window.Audio;
    window.Audio = class extends NativeAudio {
      constructor(source?: string) {
        super(source);
        window.testVoice = this;
      }
    };
  });
  await openPlayer(page);
  await recordAndStop(page, 60, 5);
  await button(page, "Aufnahme anhören").click();
  /** How far the voice is from where the video is, in seconds. Undefined while it is paused. */
  const distance = () =>
    page.evaluate(() => {
      const picture = document.querySelector("video");
      const voice = window.testVoice;
      if (!picture || !voice || voice.paused) return undefined;
      return Math.abs(picture.currentTime - 60 - voice.currentTime);
    });
  await expect.poll(distance).toBeLessThan(0.1);
  await page.waitForTimeout(1000);
  expect(await distance()).toBeLessThan(0.12);
  await takeTimeline(page).press("Home");
  await expect.poll(() => storyTime(page)).toBeLessThan(62);
  await expect.poll(distance).toBeLessThan(0.1);
  await button(page, "Pause").click();
  await expect.poll(distance).toBeUndefined();
});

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

  const storedVideos = () =>
    editor.evaluate(async (name) => {
      const rows = await new Promise<{ video: Blob }[]>((resolve, reject) => {
        const open = indexedDB.open(name);
        open.addEventListener("error", () => reject(open.error));
        open.addEventListener("success", () => {
          const db = open.result;
          const request = db.transaction("videos").objectStore("videos").getAll();
          request.addEventListener("success", () => resolve(request.result));
          request.addEventListener("error", () => reject(request.error));
          db.close();
        });
      });
      return Promise.all(
        rows.map(async (row) => Array.from(new Uint8Array(await row.video.arrayBuffer()))),
      );
    }, databaseName);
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
