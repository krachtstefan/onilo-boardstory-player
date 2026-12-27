import { type Page, expect } from "@playwright/test";
import { passageDuration } from "../src/passage";
import type { StoredSubmission } from "../src/submission-store";
import { transactions } from "./database";
import { video, videoReady } from "./video";

/** A submission a test puts into the database, with a hum as long as its passage as the voice. */
type Demo = Pick<StoredSubmission, "id" | "name" | "animal"> & Partial<StoredSubmission>;

const day = (date: number, hour: number, minute: number) =>
  new Date(2026, 11, date, hour, minute).getTime();

export const leni: Demo = {
  id: "leni",
  name: "Leni",
  animal: "rabbit",
  createdAt: day(17, 10, 42),
  passageLabel: "1:38–2:54",
  start: 98,
  end: 174,
  speed: 1,
  assessment: {
    level: "good",
    note: "Liest ruhig und deutlich. Bei „Sonnenbrille“ gestockt, das Wort noch einmal gemeinsam in Silben lesen.",
  },
};

/** Thirty seconds of story in forty seconds of reading. */
export const emil: Demo = {
  id: "emil",
  name: "Emil",
  animal: "bird",
  createdAt: day(18, 9, 15),
  passageLabel: "1:00–1:30",
  start: 60,
  end: 90,
  speed: 0.75,
};

/** Rises and falls about as often as syllables do. */
function hum(seconds: number) {
  const rate = 8000;
  const samples = Math.round(seconds * rate);
  const wave = Buffer.alloc(44 + samples);
  wave.write("RIFF", 0);
  wave.writeUInt32LE(36 + samples, 4);
  wave.write("WAVEfmt ", 8);
  wave.writeUInt32LE(16, 16);
  wave.writeUInt16LE(1, 20);
  wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(rate, 24);
  wave.writeUInt32LE(rate, 28);
  wave.writeUInt16LE(1, 32);
  wave.writeUInt16LE(8, 34);
  wave.write("data", 36);
  wave.writeUInt32LE(samples, 40);
  for (let index = 0; index < samples; index += 1) {
    const turn = (index / rate) * 2 * Math.PI;
    const loudness = 0.5 + 0.5 * Math.sin(turn * 3);
    wave.writeUInt8(Math.round(128 + 60 * loudness * Math.sin(turn * 180)), 44 + index);
  }
  return `data:audio/wav;base64,${wave.toString("base64")}`;
}

function stored(demo: Demo) {
  const submission = {
    storyId: "example",
    storyTitle: "Der Mond macht Pause",
    createdAt: Date.now(),
    passageLabel: "Abschnitt 28",
    levels: Array.from({ length: 60 }, (_, bar) => 0.2 + 0.7 * Math.abs(Math.sin(bar * 0.7))),
    audioType: "audio/wav",
    start: 60,
    end: 90,
    speed: 1 as const,
    ...demo,
  } satisfies StoredSubmission;
  return { submission, voice: hum(passageDuration(submission)) };
}

/** Puts submissions into the database and opens a page that shows them. */
export async function seed(page: Page, submissions: readonly Demo[], path = "/recordings") {
  await page.goto("/recordings");
  // The app creates its database on the first visit.
  await expect(page.getByRole("main").getByText(/^Noch keine|Aufnahmen? · /)).toBeVisible();
  const transact = await transactions(page);
  await transact.evaluate(async (run, demos) => {
    const voices = await Promise.all(
      demos.map(async ({ submission: { id }, voice }) => ({
        id,
        audio: await (await fetch(voice)).blob(),
      })),
    );
    await run(["submissions", "recordings"], "readwrite", (transaction) => {
      for (const { submission } of demos) transaction.objectStore("submissions").put(submission);
      for (const voice of voices) transaction.objectStore("recordings").put(voice);
    });
  }, submissions.map(stored));
  await page.goto(path);
}

export const reviewOf = (page: Page, name: string) =>
  page.getByRole("dialog", { name: `Aufnahme von ${name}` });

/** Waits until the picture and the voice of an open review could play. */
export async function reviewReady(page: Page, name: string) {
  await expect(reviewOf(page, name).getByRole("button", { name: "Abspielen" })).toBeEnabled();
  await videoReady(page);
}

export const openButton = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^Öffnen: Aufnahme von ${name},`) });

/** Opens a reading from the list and waits until it could play. */
export async function openFromList(page: Page, name: string) {
  await openButton(page, name).click();
  await reviewReady(page, name);
}

/** Opens Leni's assessed reading by its address. */
export async function openLeni(page: Page) {
  await seed(page, [leni], "/recordings?submission=leni");
  await reviewReady(page, "Leni");
  // The picture moves to the start of the passage once it has loaded.
  await expect
    .poll(() => video(page).evaluate((element: HTMLVideoElement) => element.currentTime))
    .toBe(98);
}

/** Every write to the database fails from now on, or every deletion. */
export const breakStore = (page: Page, method: "put" | "delete") =>
  page.evaluate((name) => {
    IDBObjectStore.prototype[name] = () => {
      throw new DOMException("Disk full", "QuotaExceededError");
    };
  }, method);

/** Removes every voice from the database. */
export async function loseVoice(page: Page) {
  const transact = await transactions(page);
  await transact.evaluate((run) =>
    run(["recordings"], "readwrite", (transaction) => {
      transaction.objectStore("recordings").clear();
    }),
  );
}
