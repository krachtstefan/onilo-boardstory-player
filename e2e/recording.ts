import { type Page, expect } from "@playwright/test";
import type { StoredSubmission } from "../src/submission-store";
import { databaseName } from "../src/test/lose-videos";
import { moveTo, video } from "./pages";

declare global {
  interface Window {
    /** The last voice the page has loaded. */
    testVoice?: HTMLAudioElement;
  }
}

/** Remembers the voice, so a test can see whether it plays. */
export const watchVoice = (page: Page) =>
  page.addInitScript(() => {
    const NativeAudio = window.Audio;
    window.Audio = class extends NativeAudio {
      constructor(source?: string) {
        super(source);
        window.testVoice = this;
      }
    };
  });

export const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });

export const storyTime = (page: Page) =>
  video(page).evaluate((element: HTMLVideoElement) => element.currentTime);

/** Records from `start` until the story has moved on by `seconds`. */
export async function record(page: Page, start: number, seconds = 1.5) {
  await moveTo(page, start);
  await button(page, "Vorlesen und aufnehmen").click();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect
    .poll(() => storyTime(page), { timeout: (seconds + 5) * 1000 })
    .toBeGreaterThan(start + seconds);
}

export async function recordAndStop(page: Page, start: number, seconds?: number) {
  await record(page, start, seconds);
  await button(page, "Aufnahme stoppen").click();
  await expect(button(page, "Aufnahme anhören")).toBeVisible();
}

export async function submitAs(page: Page, animal: string, name: string) {
  const dialog = page.getByRole("dialog", { name: "Wer bist du?" });
  await dialog.getByText(animal, { exact: true }).click();
  await dialog.getByRole("textbox", { name: "Dein Name" }).fill(name);
  await dialog.getByRole("button", { name: "Abgeben" }).click();
  await expect(dialog).toBeHidden();
}

/** Every submission in this browser, with the length and sound of its decoded audio. */
export const submitted = (page: Page) =>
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
    const [submissions, recordings] = await Promise.all([
      all<StoredSubmission>("submissions"),
      all<{ id: string; audio: Blob }>("recordings"),
    ]);
    database.close();
    const context = new AudioContext();
    try {
      const withAudio = submissions.map(async (submission) => {
        const recording = recordings.find(({ id }) => id === submission.id);
        if (!recording) throw new Error(`Missing audio for ${submission.id}`);
        const decoded = await context.decodeAudioData(await recording.audio.arrayBuffer());
        const audible = decoded.getChannelData(0).some((sample) => Math.abs(sample) > 0.001);
        return { ...submission, seconds: decoded.duration, audible };
      });
      return (await Promise.all(withAudio)).toSorted((a, b) => a.createdAt - b.createdAt);
    } finally {
      await context.close();
    }
  }, databaseName);
