// @vitest-environment node
// jsdom's Blob can't be copied into fake-indexeddb.
import "fake-indexeddb/auto";
import { Dexie } from "dexie";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { fillDisk } from "./test/fill-disk";
import { databaseName } from "./test/lose-videos";

type Library = typeof import("./story-library");
type Store = typeof import("./submission-store");

let library: Library;
let store: Store;

beforeEach(async () => {
  await Dexie.delete(databaseName);
  vi.resetModules();
  library = await import("./story-library");
  store = await import("./submission-store");
});

afterEach(() => vi.restoreAllMocks());

const submission = (id: string, storyId = "example") => ({
  id,
  storyId,
  video: "/example.mp4",
  storyTitle: "Der Mond macht Pause",
  animal: "rabbit" as const,
  name: "Leni",
  start: 60,
  end: 90,
  speed: 0.75 as const,
  passageLabel: "Abschnitte 28–40",
  levels: [0, 0.4, 1],
  audio: new Blob(["voice"], { type: "audio/webm;codecs=opus" }),
});

/** Reads the tables as #8 will find them, without the module under test. */
async function stored() {
  const db = await new Dexie(databaseName).open();
  const rows = await db.table("submissions").orderBy("createdAt").toArray();
  const recordings: { id: string; audio: Blob }[] = await db.table("recordings").toArray();
  db.close();
  return { rows, recordings };
}

const upload = (title: string) =>
  library.addStory({ title, video: new Blob([`video of ${title}`]), still: new Blob(["still"]) });

test("a submission keeps everything teachers need, and its audio in a table of its own", async () => {
  vi.spyOn(Date, "now").mockReturnValue(1_798_300_000_000);
  await store.saveSubmission(submission("a"));
  const { rows, recordings } = await stored();
  expect(rows).toEqual([
    {
      id: "a",
      storyId: "example",
      storyTitle: "Der Mond macht Pause",
      animal: "rabbit",
      name: "Leni",
      createdAt: 1_798_300_000_000,
      start: 60,
      end: 90,
      speed: 0.75,
      passageLabel: "Abschnitte 28–40",
      levels: [0, 0.4, 1],
      audioType: "audio/webm;codecs=opus",
    },
  ]);
  expect(recordings).toHaveLength(1);
  expect(recordings[0]?.id).toBe("a");
  expect(await recordings[0]?.audio.text()).toBe("voice");
});

test("several submissions of the same passage stay apart", async () => {
  await store.saveSubmission(submission("a"));
  await store.saveSubmission(submission("b"));
  const { rows, recordings } = await stored();
  expect(new Set(rows.map(({ id }) => id))).toEqual(new Set(["a", "b"]));
  expect(recordings).toHaveLength(2);
});

test("submitting the same take twice stores it once", async () => {
  await Promise.all([store.saveSubmission(submission("a")), store.saveSubmission(submission("a"))]);
  const { rows, recordings } = await stored();
  expect([rows.length, recordings.length]).toEqual([1, 1]);
});

test.each(["submissions", "recordings"])(
  "a full disk while writing to “%s” leaves nothing behind",
  async (table) => {
    fillDisk(table);
    await expect(store.saveSubmission(submission("a"))).rejects.toThrow("Disk full");
    vi.restoreAllMocks();
    expect(await stored()).toEqual({ rows: [], recordings: [] });
  },
);

test("deleting a story keeps its video while a submission refers to it", async () => {
  const kept = await upload("Der Drache");
  const { video: original } = await library.loadActiveStory();
  const unused = await upload("Eine Laterne für Mila");
  fillDisk("videos");
  await store.saveSubmission({ ...submission("a", kept), video: original });
  vi.restoreAllMocks();
  await library.deleteStory(kept);
  await library.deleteStory(unused);
  const video = await library.loadVideo(kept);
  expect(video instanceof Blob && (await video.text())).toBe("video of Der Drache");
  expect(await library.loadVideo(unused)).toBeUndefined();
  expect((await library.loadActiveStory()).id).toBe(library.exampleId);
});

test("submitting after deletion restores only the video from the open player", async () => {
  const storyId = await upload("Der Drache");
  const { video } = await library.loadActiveStory();
  await library.deleteStory(storyId);
  expect(await library.loadVideo(storyId)).toBeUndefined();
  await store.saveSubmission({ ...submission("a", storyId), video });
  const restored = await library.loadVideo(storyId);
  expect(restored instanceof Blob && (await restored.text())).toBe("video of Der Drache");
  expect((await library.loadActiveStory()).id).toBe(library.exampleId);
  const db = await new Dexie(databaseName).open();
  expect(await db.table("stories").count()).toBe(0);
  expect(await db.table("stills").count()).toBe(0);
  db.close();
  const { rows, recordings } = await stored();
  expect(rows).toMatchObject([{ id: "a", storyId }]);
  expect(rows[0]).not.toHaveProperty("video");
  expect(await recordings[0]?.audio.text()).toBe("voice");
});

test.each(["videos", "recordings", "submissions"])(
  "a failed write to %s rolls back the entire restoration",
  async (table) => {
    const storyId = await upload("Der Drache");
    const { video } = await library.loadActiveStory();
    await library.deleteStory(storyId);
    fillDisk(table);
    await expect(store.saveSubmission({ ...submission("a", storyId), video })).rejects.toThrow(
      "Disk full",
    );
    expect(await stored()).toEqual({ rows: [], recordings: [] });
    expect(await library.loadVideo(storyId)).toBeUndefined();
  },
);

test("the example needs no stored video", async () => {
  const { video } = await library.loadActiveStory();
  fillDisk("videos");
  await store.saveSubmission({ ...submission("a"), video });
  const { rows } = await stored();
  expect(rows).toHaveLength(1);
  expect(rows[0]).not.toHaveProperty("video");
  const db = await new Dexie(databaseName).open();
  expect(await db.table("videos").count()).toBe(0);
  db.close();
});

test("the upgrade keeps every story and setting", async () => {
  const old = new Dexie(databaseName);
  old.version(2).stores({ stories: "id, createdAt", videos: "id", stills: "id", settings: "id" });
  await old.table("stories").add({ id: "upload", title: "Drache", createdAt: 1, sections: [] });
  await old.table("videos").add({ id: "upload", video: new Blob(["video"]) });
  await old.table("stills").add({ id: "upload", still: new Blob(["cover"]) });
  await old.table("settings").add({
    id: "settings",
    activeStoryId: "upload",
    exampleTitle: "Unser Mond",
    exampleSections: [{ id: "0", start: 0, title: "Los" }],
    exampleResetId: "reset",
  });
  old.close();

  await store.saveSubmission(submission("a", "upload"));
  const active = await library.loadActiveStory();
  expect(active).toMatchObject({ id: "upload", title: "Drache", sections: [] });
  expect(active.video instanceof Blob && (await active.video.text())).toBe("video");
  expect(await (await library.loadActiveCover()).still?.text()).toBe("cover");
  await library.openStory(library.exampleId);
  expect(await library.loadActiveStory()).toMatchObject({
    title: "Unser Mond",
    resetId: "reset",
    sections: [{ start: 0, title: "Los" }],
  });
});
