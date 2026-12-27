// @vitest-environment node
// jsdom's Blob can't be copied into fake-indexeddb.
import "fake-indexeddb/auto";
import { Dexie } from "dexie";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { addSection, renameSection } from "../section-editing";
import type { Library } from "../story-library";
import { fillDisk } from "@/test/break-store";
import { databaseName, loseVideos } from "@/test/lose-videos";

type StoryLibrary = typeof import("../story-library");

let library: StoryLibrary;
const cleanups: (() => void)[] = [];

/** A fresh module has nothing in memory, like the page after a refresh. */
async function refresh() {
  vi.resetModules();
  library = await import("../story-library");
}

beforeEach(async () => {
  await new Promise((resolve, reject) => {
    const deleting = indexedDB.deleteDatabase(databaseName);
    deleting.addEventListener("success", resolve);
    deleting.addEventListener("error", reject);
  });
  await refresh();
});

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** What the editor shows, kept up to date. */
async function openEditor() {
  const seen = vi.fn<(library: Library) => void>();
  cleanups.push(library.watchLibrary(seen));
  await vi.waitFor(() => expect(seen).toHaveBeenCalled());
  const current = () => {
    const latest = seen.mock.lastCall?.[0];
    if (!latest) throw new Error("The library hasn't loaded");
    return latest;
  };
  return {
    titles: () => current().stories.map(({ title }) => title),
    active: () => current().active,
  };
}

const upload = (title: string) =>
  library.addStory({
    title,
    video: new Blob([`video of ${title}`], { type: "video/mp4" }),
    still: new Blob([`still of ${title}`], { type: "image/jpeg" }),
  });

const text = (content: string | Blob | undefined) =>
  content instanceof Blob ? content.text() : content;

const starts = (sections: readonly { start: number }[]) => sections.map(({ start }) => start);

/** Changes the title of the example's second section. */
const renameInExample = (title: string) =>
  library.editSections({ id: library.exampleId }, (sections) =>
    renameSection(sections, sections[1]?.id ?? "", title),
  );

const exampleTitle = "Der Mond macht Pause";

describe("without any uploads", () => {
  test("the example opens everywhere", async () => {
    const editor = await openEditor();
    expect(editor.titles()).toEqual([exampleTitle]);
    expect(editor.active()).toMatchObject({ id: library.exampleId, title: exampleTitle });
    expect(editor.active().sections).toHaveLength(80);
    expect(await library.loadActiveCover()).toEqual({ id: library.exampleId, title: exampleTitle });
    const story = await library.loadActiveStory();
    expect(story.title).toBe(exampleTitle);
    expect(story.video).toBe("/assets/der-mond-macht-pause.mp4");
    expect(starts(story.sections).slice(0, 2)).toEqual([0, 2.37]);
    expect(starts(story.sections.filter(({ title }) => title))).toEqual([
      0, 33, 66.54, 102.4, 137.54,
    ]);
    expect(await library.loadVideo(library.exampleId)).toBe(story.video);
  });
});

describe("uploading", () => {
  test("a new story opens in the editor, on the starting page and in the player", async () => {
    const editor = await openEditor();
    const id = await upload("Der Drache");
    await vi.waitFor(() =>
      expect(editor.active()).toMatchObject({ id, title: "Der Drache", sections: [] }),
    );
    const cover = await library.loadActiveCover();
    expect(cover.title).toBe("Der Drache");
    expect(await text(cover.still)).toBe("still of Der Drache");
    const story = await library.loadActiveStory();
    expect(story).toMatchObject({ id, title: "Der Drache", sections: [] });
    expect(await text(story.video)).toBe("video of Der Drache");
  });

  test("everything is still there after a refresh, newest story first", async () => {
    // Two uploads in one millisecond would have no order.
    let clock = 0;
    vi.spyOn(Date, "now").mockImplementation(() => (clock += 1));
    const id = await upload("Der Drache");
    await upload("Eine Laterne für Mila");
    await library.editSections({ id }, (sections) => addSection(sections, 12, 40));
    await refresh();
    const editor = await openEditor();
    expect(editor.titles()).toEqual([exampleTitle, "Eine Laterne für Mila", "Der Drache"]);
    expect(editor.active().title).toBe("Eine Laterne für Mila");
    expect(await text(await library.loadVideo(id))).toBe("video of Der Drache");
    await library.openStory(id);
    expect(starts((await library.loadActiveStory()).sections)).toEqual([0, 12]);
  });

  test.each(["stories", "videos", "stills", "settings"])(
    "a full disk while writing to “%s” leaves no trace of the new story",
    async (store) => {
      const kept = await upload("Der Drache");
      const editor = await openEditor();
      fillDisk(store);
      await expect(upload("Zu groß")).rejects.toThrow("Disk full");
      vi.restoreAllMocks();
      expect(await library.loadActiveStory()).toMatchObject({ id: kept, title: "Der Drache" });
      expect(editor.titles()).toEqual([exampleTitle, "Der Drache"]);
      await refresh();
      expect((await openEditor()).titles()).toEqual([exampleTitle, "Der Drache"]);
    },
  );

  test("asks the browser to keep the data once, and takes no for an answer", async () => {
    const persist = vi.fn<() => Promise<boolean>>().mockRejectedValue(new Error("No"));
    vi.stubGlobal("navigator", { storage: { persist } });
    await upload("Der Drache");
    await upload("Eine Laterne für Mila");
    expect(persist).toHaveBeenCalledOnce();
  });

  test("doesn't ask after a failed upload", async () => {
    const persist = vi.fn<() => Promise<boolean>>().mockResolvedValue(true);
    vi.stubGlobal("navigator", { storage: { persist } });
    fillDisk("videos");
    await expect(upload("Zu groß")).rejects.toThrow("Disk full");
    expect(persist).not.toHaveBeenCalled();
    vi.restoreAllMocks();
    await upload("Der Drache");
    expect(persist).toHaveBeenCalledOnce();
  });
});

describe("switching", () => {
  test("changes the active story and deletes nothing", async () => {
    const drache = await upload("Der Drache");
    const laterne = await upload("Eine Laterne für Mila");
    const editor = await openEditor();
    await library.openStory(drache);
    await vi.waitFor(() => expect(editor.active().title).toBe("Der Drache"));
    await library.openStory(library.exampleId);
    await vi.waitFor(() => expect(editor.active().title).toBe(exampleTitle));
    expect(editor.titles()).toHaveLength(3);
    expect(await text(await library.loadVideo(laterne))).toBe("video of Eine Laterne für Mila");
  });

  test("a full disk keeps the active story", async () => {
    await upload("Der Drache");
    fillDisk("settings");
    await expect(library.openStory(library.exampleId)).rejects.toThrow("Disk full");
    expect((await library.loadActiveStory()).title).toBe("Der Drache");
  });
});

describe("deleting", () => {
  test("the active story makes the example active", async () => {
    const id = await upload("Der Drache");
    const editor = await openEditor();
    await library.deleteStory(id);
    await vi.waitFor(() => expect(editor.active().title).toBe(exampleTitle));
    expect(editor.titles()).toEqual([exampleTitle]);
    expect(await library.loadVideo(id)).toBeUndefined();
    expect((await library.loadActiveStory()).title).toBe(exampleTitle);
  });

  test("another story keeps the active one", async () => {
    const drache = await upload("Der Drache");
    await upload("Eine Laterne für Mila");
    await library.deleteStory(drache);
    expect((await library.loadActiveStory()).title).toBe("Eine Laterne für Mila");
  });

  test("a failure keeps the whole story, its video and its place in the player", async () => {
    const id = await upload("Der Drache");
    fillDisk("settings");
    await expect(library.deleteStory(id)).rejects.toThrow("Disk full");
    const story = await library.loadActiveStory();
    expect(story).toMatchObject({ id, title: "Der Drache" });
    expect(await text(story.video)).toBe("video of Der Drache");
  });

  test("a story deleted in another tab can't come back through a late edit", async () => {
    const id = await upload("Der Drache");
    await library.deleteStory(id);
    expect(await library.renameStory({ id }, "Zurück")).toBe(false);
    expect(await library.editSections({ id }, (sections) => addSection(sections, 10, 40))).toBe(
      undefined,
    );
    await library.openStory(id);
    expect((await openEditor()).active().title).toBe(exampleTitle);
  });
});

describe("editing", () => {
  test("two edits in a row both count, even though neither waited for the other", async () => {
    const id = await upload("Der Drache");
    await Promise.all([
      library.editSections({ id }, (sections) => addSection(sections, 10, 40)),
      library.editSections({ id }, (sections) => addSection(sections, 20, 40)),
      library.renameStory({ id }, "Der kleine Drache"),
    ]);
    const story = await library.loadActiveStory();
    expect(story.title).toBe("Der kleine Drache");
    expect(starts(story.sections)).toEqual([0, 10, 20]);
  });

  test("returns the stored sections, or nothing when the edit changed nothing", async () => {
    const id = await upload("Der Drache");
    const add = () => library.editSections({ id }, (sections) => addSection(sections, 10, 40));
    expect(starts((await add()) ?? [])).toEqual([0, 10]);
    expect(await add()).toBeUndefined();
  });

  test("a full disk keeps the sections and the title as they were", async () => {
    const id = await upload("Der Drache");
    await library.editSections({ id }, (sections) => addSection(sections, 10, 40));
    const editor = await openEditor();
    fillDisk("stories");
    await expect(
      library.editSections({ id }, (sections) => addSection(sections, 20, 40)),
    ).rejects.toThrow("Disk full");
    await expect(library.renameStory({ id }, "Neu")).rejects.toThrow("Disk full");
    expect(editor.active().title).toBe("Der Drache");
    expect(starts(editor.active().sections)).toEqual([0, 10]);
    expect(starts((await library.loadActiveStory()).sections)).toEqual([0, 10]);
  });
});

describe("the example", () => {
  test("upgrading replaces only the old example, keeping the active upload and its media", async () => {
    const old = new Dexie(databaseName);
    old.version(1).stores({ stories: "id, createdAt", videos: "id", stills: "id", settings: "id" });
    const id = "upload";
    await old.table("stories").add({ id, title: "Drache", createdAt: 1, sections: [{ start: 0 }] });
    await old.table("videos").add({ id, video: new Blob(["video"]) });
    await old.table("stills").add({ id, still: new Blob(["cover"]) });
    await old.table("settings").add({
      id: "settings",
      activeStoryId: id,
      exampleTitle: "Unser Klima",
      exampleSections: [{ id: "0", start: 0, title: "SDG" }],
    });
    old.close();

    expect(await text((await library.loadActiveCover()).still)).toBe("cover");
    const active = await library.loadActiveStory();
    expect(active).toMatchObject({ id, title: "Drache", sections: [{ start: 0 }] });
    expect(await text(active.video)).toBe("video");
    await library.openStory(library.exampleId);
    expect((await library.loadActiveCover()).title).toBe(exampleTitle);
    expect((await library.loadActiveStory()).sections).toHaveLength(80);
  });

  test("keeps a new title and changed sections, and can go back to the originals", async () => {
    const editor = await openEditor();
    expect(await library.renameStory(editor.active(), "Unser Klima")).toBe(true);
    await renameInExample("Los geht’s");
    await refresh();
    const story = await library.loadActiveStory();
    expect(story.title).toBe("Unser Klima");
    expect(story.sections[1]).toMatchObject({ start: 2.37, title: "Los geht’s" });
    expect(story.video).toBe("/assets/der-mond-macht-pause.mp4");
    expect((await library.loadActiveCover()).title).toBe("Unser Klima");
    const changed = await openEditor();
    expect(changed.titles()).toEqual(["Unser Klima"]);

    await library.resetExample();
    await vi.waitFor(() => expect(changed.titles()).toEqual([exampleTitle]));
    const original = await library.loadActiveStory();
    expect(original.title).toBe(exampleTitle);
    expect(original.sections).toHaveLength(80);
    expect(original.sections[1]).not.toHaveProperty("title");
  });

  test("a reset before any change also invalidates older edits", async () => {
    const first = await library.loadActiveStory();
    await library.resetExample();
    expect(await library.renameStory(first, "Entwurf")).toBe(false);
    expect((await library.loadActiveStory()).title).toBe(exampleTitle);
  });

  test("only an explicit reset invalidates older edits, including edits from before the first reset", async () => {
    const first = await library.loadActiveStory();
    expect(first.resetId).toBeUndefined();
    await library.renameStory(first, "Unser Klima");
    await library.resetExample();
    const restored = await library.loadActiveStory();
    expect(restored.resetId).toBeTruthy();
    expect(await library.renameStory(first, "Entwurf")).toBe(false);
    expect(await library.editSections(first, () => [])).toBeUndefined();
    expect(await library.renameStory(restored, "Neu")).toBe(true);
    expect(await library.editSections(restored, () => [])).toEqual([]);
    expect((await library.loadActiveStory()).resetId).toBe(restored.resetId);
    await library.resetExample();
    expect((await library.loadActiveStory()).resetId).not.toBe(restored.resetId);
  });

  test("can lose all its sections and stays empty", async () => {
    await library.editSections({ id: library.exampleId }, () => []);
    await refresh();
    expect((await library.loadActiveStory()).sections).toEqual([]);
    const editor = await openEditor();
    expect(editor.active().sections).toEqual([]);
  });

  test("keeps its changes while another story is open, and a reset leaves that one open", async () => {
    await library.renameStory({ id: library.exampleId }, "Unser Klima");
    const id = await upload("Der Drache");
    await library.openStory(id);
    expect((await openEditor()).titles()).toEqual(["Unser Klima", "Der Drache"]);
    await library.resetExample();
    const editor = await openEditor();
    expect(editor.titles()).toEqual([exampleTitle, "Der Drache"]);
    expect(editor.active().id).toBe(id);
  });

  test("a full disk keeps the title and the changes as they were", async () => {
    await library.renameStory({ id: library.exampleId }, "Unser Klima");
    fillDisk("settings");
    await expect(library.renameStory({ id: library.exampleId }, "Neu")).rejects.toThrow(
      "Disk full",
    );
    await expect(library.resetExample()).rejects.toThrow("Disk full");
    expect((await library.loadActiveStory()).title).toBe("Unser Klima");
  });

  test("can't be deleted", async () => {
    await renameInExample("Los geht’s");
    await library.deleteStory(library.exampleId);
    const editor = await openEditor();
    expect(editor.titles()).toEqual([exampleTitle]);
    expect(editor.active().sections[1]?.title).toBe("Los geht’s");
  });
});

describe("when the active story can't be loaded", () => {
  test("a missing video opens the example, while the editor still lists the story", async () => {
    const id = await upload("Der Drache");
    await loseVideos(databaseName);
    expect(await library.loadActiveStory()).toMatchObject({
      id: library.exampleId,
      title: exampleTitle,
    });
    expect(await library.loadActiveCover()).toEqual({ id: library.exampleId, title: exampleTitle });
    const editor = await openEditor();
    expect(editor.active().title).toBe("Der Drache");
    expect(await library.loadVideo(id)).toBeUndefined();

    await library.renameStory({ id: library.exampleId }, "Unser Klima");
    expect((await library.loadActiveStory()).title).toBe("Unser Klima");
    expect((await library.loadActiveCover()).title).toBe("Unser Klima");
  });

  test("a browser without a usable database opens the example", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("Not allowed", "InvalidStateError");
    });
    expect((await library.loadActiveStory()).title).toBe(exampleTitle);
    expect((await library.loadActiveCover()).title).toBe(exampleTitle);
    expect((await openEditor()).active().title).toBe(exampleTitle);
    await expect(upload("Der Drache")).rejects.toThrow("Not allowed");
  });
});
