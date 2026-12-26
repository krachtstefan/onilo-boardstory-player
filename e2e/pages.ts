import { type Page, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { exampleStory } from "../src/example-story";
import { openLeni } from "./submissions";

export type PageCase = {
  name: string;
  path: string;
  ready: (page: Page) => Promise<unknown>;
};

export const heading = (name: string) => (page: Page) =>
  expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();

/** The timeline's preview has a video too. */
export const video = (page: Page) => page.locator("video").first();

export async function moveTo(page: Page, seconds: number) {
  await video(page).evaluate((element: HTMLVideoElement, to) => {
    element.currentTime = to;
  }, seconds);
  await videoReady(page);
}

export const videoReady = (page: Page) =>
  page.waitForFunction(() => {
    const element = document.querySelector("video");
    return element && element.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !element.seeking;
  });

export function holdRequest() {
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { release, released };
}

/** Give Chrome the opening frames, then hold the next range until the test restores the connection. */
export async function limitStory(page: Page) {
  const { release, released } = holdRequest();
  const path = exampleStory.videoUrl;
  await page.route(path, async (route) => {
    const range = route.request().headers()["range"];
    if (!range || range.startsWith("bytes=0-")) {
      const response = await route.fetch({ headers: { range: "bytes=0-1048575" } });
      await route.fulfill({ response });
    } else if (Number(range.slice(6).split("-")[0]) > 30_000_000) {
      // Chrome also probes the tail for metadata.
      await route.continue();
    } else {
      await released;
      await route.continue();
    }
  });
  return release;
}

/** Opens the player and waits for a part of the story that doesn't arrive. */
export async function bufferStory(page: Page) {
  const release = await limitStory(page);
  await page.goto("/player", { waitUntil: "domcontentloaded" });
  await videoReady(page);
  await page.getByRole("button", { name: "Abspielen" }).click();
  await video(page).evaluate((element: HTMLVideoElement) => {
    element.currentTime = 100;
  });
  return release;
}

/** 5.4 seconds with sound: red until 0.4, green until 2, blue until 4, then yellow. */
const storyFile = readFileSync(new URL("./fixtures/story.mp4", import.meta.url));

/** Uploads a small video in the editor. */
export const uploadStory = (page: Page, name = "Der Drache im Schulgarten.mp4") =>
  page
    .getByLabel("Video hochladen")
    .setInputFiles({ name, mimeType: "video/mp4", buffer: storyFile });

/** Stops uploads at their first step, reading the file, until the returned function is called. */
export async function holdUploads(page: Page) {
  await page.evaluate(() => {
    const released = new Promise((resolve) => {
      window.addEventListener("release-uploads", resolve, { once: true });
    });
    Blob.prototype.text = async function text() {
      await released;
      return new Response(this).text();
    };
  });
  return () => page.evaluate(() => window.dispatchEvent(new Event("release-uploads")));
}

/** Uploads a video and waits for its player. Until then the page still shows the last story's. */
export async function openNewStory(page: Page) {
  await uploadStory(page);
  await expect(page.getByText("Noch keine Abschnitte.")).toBeVisible();
  // The story opens just before the upload reports its result.
  await expect(page.getByText(/^Das Video wird geprüft/)).toBeHidden();
  await videoReady(page);
}

/** The control above the player with the open story's title. */
export const storyPicker = (page: Page) =>
  page.getByRole("combobox", { name: "Boardstory", exact: true });

/** Opens the list of stories with the mouse and waits until someone can type. */
export async function openStoryList(page: Page) {
  await storyPicker(page).click();
  await expect(page.getByRole("combobox", { name: "Boardstory suchen" })).toBeFocused();
}

export async function pickStory(page: Page, title: string) {
  await openStoryList(page);
  await page.getByRole("option", { name: title }).click();
  // The control already shows the choice while it is being stored. The title field waits for it.
  await expect(page.getByRole("textbox", { name: "Titel der Boardstory" })).toHaveValue(
    title.replace(" (Beispiel)", ""),
  );
}

/** Waits until nothing on the page fades or moves anymore. */
export const animationsDone = (page: Page) =>
  page.waitForFunction(() =>
    document.getAnimations().every(({ playState }) => playState !== "running"),
  );

/** A file for the editor's import. */
export const sectionFile = (sections: unknown[]) => ({
  name: "abschnitte.json",
  mimeType: "application/json",
  buffer: Buffer.from(JSON.stringify(sections)),
});

export const pages: PageCase[] = [
  { name: "home", path: "/", ready: heading("Hör zu und lies selbst vor!") },
  { name: "editor", path: "/editor", ready: videoReady },
  {
    name: "recordings",
    path: "/recordings",
    ready: (page) => expect(page.getByText("Noch keine Aufnahmen abgegeben.")).toBeVisible(),
  },
  {
    name: "recordings with an assessed one open",
    path: "/recordings?submission=leni",
    ready: (page) => openLeni(page),
  },
  { name: "player", path: "/player", ready: videoReady },
  {
    name: "unknown address",
    path: "/gibt-es-nicht",
    ready: heading("Diese Seite gibt es nicht."),
  },
  { name: "listening", path: "/design", ready: videoReady },
];
