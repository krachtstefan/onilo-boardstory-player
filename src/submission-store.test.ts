// @vitest-environment node
// jsdom's Blob can't be copied into fake-indexeddb.
import "fake-indexeddb/auto";
import { Dexie } from "dexie";
import { afterEach, beforeEach, describe, expect, onTestFinished, test, vi } from "vite-plus/test";
import type { StoredSubmission } from "./submission-store";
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

/** Reads the tables without the module under test. */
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

/** What the teacher's list shows, kept up to date. */
async function openList() {
  const seen = vi.fn<(rows: readonly StoredSubmission[]) => void>();
  onTestFinished(store.watchSubmissions(seen, () => {}));
  await vi.waitFor(() => expect(seen).toHaveBeenCalled());
  return () => (seen.mock.lastCall?.[0] ?? []).map(({ id, assessment }) => ({ id, assessment }));
}

test("the list has the newest submission first and follows every change", async () => {
  const clock = vi.spyOn(Date, "now");
  clock.mockReturnValue(1000);
  await store.saveSubmission(submission("old"));
  const rows = await openList();
  clock.mockReturnValue(2000);
  await store.saveSubmission(submission("new"));
  await vi.waitFor(() => expect(rows().map(({ id }) => id)).toEqual(["new", "old"]));
  await store.assessSubmission("old", { level: "good", note: "Liest ruhig." });
  await vi.waitFor(() =>
    expect(rows()[1]).toEqual({ id: "old", assessment: { level: "good", note: "Liest ruhig." } }),
  );
  await store.deleteSubmission("new");
  await vi.waitFor(() => expect(rows().map(({ id }) => id)).toEqual(["old"]));
});

test("the list reads neither voices nor videos", async () => {
  await store.saveSubmission(submission("a"));
  const read = new Set<string>();
  for (const method of ["get", "getAll", "openCursor"] as const) {
    const original = IDBObjectStore.prototype[method];
    vi.spyOn(IDBObjectStore.prototype, method).mockImplementation(function (
      this: IDBObjectStore,
      ...args: unknown[]
    ) {
      read.add(this.name);
      return Reflect.apply(original, this, args);
    });
  }
  const rows = await openList();
  expect(rows()).toHaveLength(1);
  expect([...read].filter((name) => name !== "submissions")).toEqual([]);
});

test("a voice is read by the id of its submission", async () => {
  await store.saveSubmission(submission("a"));
  expect(await (await store.loadRecording("a"))?.text()).toBe("voice");
  expect(await store.loadRecording("b")).toBeUndefined();
});

test("an assessment can be corrected and its note cleared", async () => {
  await store.saveSubmission(submission("a"));
  await store.assessSubmission("a", { level: "practise", note: "Gestockt." });
  await store.assessSubmission("a", { level: "very-good", note: "" });
  const { rows } = await stored();
  expect(rows[0]).toMatchObject({
    name: "Leni",
    assessment: { level: "very-good", note: "" },
  });
});

test("assessing a submission that is gone fails", async () => {
  await expect(store.assessSubmission("gone", { level: "good", note: "" })).rejects.toThrow();
  expect((await stored()).rows).toEqual([]);
});

test("a full disk keeps the last assessment", async () => {
  await store.saveSubmission(submission("a"));
  await store.assessSubmission("a", { level: "good", note: "" });
  fillDisk("submissions");
  await expect(store.assessSubmission("a", { level: "practise", note: "Neu" })).rejects.toThrow(
    "Disk full",
  );
  vi.restoreAllMocks();
  expect((await stored()).rows[0]).toMatchObject({ assessment: { level: "good", note: "" } });
});

describe("deleting a submission", () => {
  const hasVideo = async (id: string) => (await library.loadVideo(id)) !== undefined;

  test("takes its voice along and leaves the others alone", async () => {
    await store.saveSubmission(submission("a"));
    await store.saveSubmission(submission("b"));
    await store.deleteSubmission("a");
    const { rows, recordings } = await stored();
    expect(rows.map(({ id }) => id)).toEqual(["b"]);
    expect(recordings.map(({ id }) => id)).toEqual(["b"]);
  });

  test("keeps the video while its story is in the library", async () => {
    const storyId = await upload("Der Drache");
    await store.saveSubmission(submission("a", storyId));
    await store.deleteSubmission("a");
    expect(await hasVideo(storyId)).toBe(true);
    await library.deleteStory(storyId);
    expect(await hasVideo(storyId)).toBe(false);
  });

  test("removes the video with the last submission of a deleted story", async () => {
    const storyId = await upload("Der Drache");
    await store.saveSubmission(submission("a", storyId));
    await store.saveSubmission(submission("b", storyId));
    await library.deleteStory(storyId);
    await store.deleteSubmission("a");
    expect(await hasVideo(storyId)).toBe(true);
    expect(await (await store.loadRecording("b"))?.text()).toBe("voice");
    await store.deleteSubmission("b");
    expect(await hasVideo(storyId)).toBe(false);
  });

  test("never touches the example or another story's video", async () => {
    const other = await upload("Der Drache");
    await store.saveSubmission(submission("a"));
    await store.deleteSubmission("a");
    expect(await library.loadVideo("example")).toBe("/assets/der-mond-macht-pause.mp4");
    expect(await hasVideo(other)).toBe(true);
  });

  test("keeps everything if one part can't be deleted", async () => {
    const storyId = await upload("Der Drache");
    await store.saveSubmission(submission("a", storyId));
    await library.deleteStory(storyId);
    const remove = IDBObjectStore.prototype.delete;
    vi.spyOn(IDBObjectStore.prototype, "delete").mockImplementation(function (
      this: IDBObjectStore,
      ...args
    ) {
      if (this.name === "videos") throw new DOMException("Broken", "UnknownError");
      return remove.apply(this, args);
    });
    await expect(store.deleteSubmission("a")).rejects.toThrow();
    vi.restoreAllMocks();
    const { rows, recordings } = await stored();
    expect([rows.length, recordings.length]).toEqual([1, 1]);
    expect(await hasVideo(storyId)).toBe(true);
  });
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
