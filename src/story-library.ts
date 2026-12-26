import { Dexie, liveQuery } from "dexie";
import { exampleStory } from "./example-story";
import type { Sections } from "./section-editing";

/*
 * The Boardstories in this browser: the example and everything teachers have uploaded. Videos and
 * stills have their own tables, so a list or an edit never reads them.
 */

export const maxTitleLength = 100;

/** Edits started before an explicit reset must not overwrite the restored example. */
type StoryRef = { id: string; resetId?: string };
export type LibraryStory = StoryRef & { title: string; sections: Sections };

export type Library = {
  /** The example first, then uploads from new to old. */
  stories: readonly LibraryStory[];
  active: LibraryStory;
};

/** There is one row. Without `activeStoryId` the example is active. */
type Settings = {
  id: "settings";
  activeStoryId?: string;
  /** The example's own title and sections, each only stored once a teacher has changed it. */
  exampleTitle?: string;
  exampleSections?: Sections;
  exampleResetId?: string;
};

const db = new Dexie("onilo-boardstories");
db.version(1).stores({ stories: "id, createdAt", videos: "id", stills: "id", settings: "id" });
// Version 1's edits belong to the previous video. Keep the teacher's active upload.
db.version(2).upgrade((transaction) =>
  transaction
    .table<Settings>("settings")
    .toCollection()
    .modify((saved) => {
      delete saved.exampleTitle;
      delete saved.exampleSections;
      delete saved.exampleResetId;
    }),
);
const stories = db.table<LibraryStory & { createdAt: number }, string>("stories");
// The ids below are those of the stories.
const videos = db.table<{ id: string; video: Blob }, string>("videos");
const stills = db.table<{ id: string; still: Blob }, string>("stills");
const settings = db.table<Settings, string>("settings");

export const exampleId = "example";

const originalSections: Sections = exampleStory.sections.map((section, index) => ({
  ...section,
  id: String(index),
}));

const example = (saved?: Settings): LibraryStory => ({
  id: exampleId,
  ...(saved?.exampleResetId && { resetId: saved.exampleResetId }),
  title: saved?.exampleTitle ?? exampleStory.title,
  sections: saved?.exampleSections ?? originalSections,
});

async function readSettings(): Promise<Settings> {
  return (await settings.get("settings")) ?? { id: "settings" };
}

async function readLibrary(): Promise<Library> {
  try {
    const [saved, uploads] = await db.transaction("r", settings, stories, () =>
      Promise.all([readSettings(), stories.orderBy("createdAt").toArray()]),
    );
    const first = example(saved);
    return {
      stories: [first, ...uploads.toReversed()],
      active: uploads.find(({ id }) => id === saved.activeStoryId) ?? first,
    };
  } catch {
    // Without a database the example still works. A live query would hide the error and never answer.
    return { stories: [example()], active: example() };
  }
}

/** Calls back with the library now and after every change, also from other tabs. */
export function watchLibrary(onChange: (library: Library) => void) {
  const subscription = liveQuery(readLibrary).subscribe(onChange);
  return () => subscription.unsubscribe();
}

/** What the starting page shows of the active story. The example's still ships with the app. */
export async function loadActiveCover(): Promise<{ id: string; title: string; still?: Blob }> {
  const fallback: { id: string; title: string } = { id: exampleId, title: exampleStory.title };
  try {
    return await db.transaction("r", settings, stories, videos, stills, async () => {
      const { activeStoryId: id, exampleTitle } = await readSettings();
      if (exampleTitle) fallback.title = exampleTitle;
      if (!id || id === exampleId) return fallback;
      // Check the video key without loading up to 500 MB for the starting page.
      const [story, count, cover] = await Promise.all([
        stories.get(id),
        videos.where("id").equals(id).count(),
        stills.get(id),
      ]);
      if (!story || !count) return fallback;
      return { id, title: story.title, ...(cover && { still: cover.still }) };
    });
  } catch {
    return fallback;
  }
}

/** The active story for the player, with its video. */
export async function loadActiveStory(): Promise<LibraryStory & { video: string | Blob }> {
  let fallback = example();
  try {
    const upload = await db.transaction("r", settings, stories, videos, async () => {
      const saved = await readSettings();
      fallback = example(saved);
      const id = saved.activeStoryId;
      if (!id || id === exampleId) return undefined;
      const [story, video] = await Promise.all([stories.get(id), loadVideo(id)]);
      if (story && video) return { id, title: story.title, sections: story.sections, video };
      return undefined;
    });
    if (upload) return upload;
  } catch {
    // The example works without the database.
  }
  return { ...fallback, video: exampleStory.videoUrl };
}

/** The example's video is a URL, an uploaded one is a blob. Undefined if it's missing. */
export async function loadVideo(id: string): Promise<string | Blob | undefined> {
  if (id === exampleId) return exampleStory.videoUrl;
  return (await videos.get(id))?.video;
}

/** Saves an uploaded story and makes it the active one. Returns its id. */
export async function addStory({
  title,
  video,
  still,
}: {
  title: string;
  video: Blob;
  still: Blob;
}) {
  const id = crypto.randomUUID();
  const first = await db.transaction("rw", stories, videos, stills, settings, async () => {
    const [count, saved] = await Promise.all([stories.count(), readSettings()]);
    await Promise.all([
      stories.add({ id, title, sections: [], createdAt: Date.now() }),
      videos.add({ id, video }),
      stills.add({ id, still }),
      settings.put({ ...saved, activeStoryId: id }),
    ]);
    return count === 0;
  });
  if (first) void askToKeepData();
  return id;
}

/** Browsers may clear stored data when space runs low, unless they agree to keep it. */
async function askToKeepData() {
  try {
    await navigator.storage.persist();
  } catch {
    // Everything works without the promise.
  }
}

export function openStory(id: string) {
  return db.transaction("rw", settings, async () => {
    await settings.put({ ...(await readSettings()), activeStoryId: id });
  });
}

/** Returns whether there was something to change. */
export async function renameStory({ id, resetId }: StoryRef, title: string) {
  if (id !== exampleId) return (await stories.update(id, { title })) > 0;
  return db.transaction("rw", settings, async () => {
    const saved = await readSettings();
    const current = example(saved);
    if (current.resetId !== resetId || title === current.title) return false;
    await settings.put({ ...saved, exampleTitle: title });
    return true;
  });
}

/** Takes a story off the list. If it was active, the example takes its place. */
export function deleteStory(id: string) {
  return db.transaction("rw", stories, videos, stills, settings, async () => {
    const [{ activeStoryId, ...rest }] = await Promise.all([
      readSettings(),
      stories.delete(id),
      stills.delete(id),
      // #7 keeps the video while a submission refers to it.
      videos.delete(id),
    ]);
    if (activeStoryId === id) await settings.put(rest);
  });
}

/**
 * Applies an edit to the sections as they are stored now, not as the caller last saw them. So two
 * quick edits or two open tabs can't overwrite each other. An edit that returns its input changes
 * nothing. Returns the new sections, or undefined if nothing changed.
 */
export function editSections({ id, resetId }: StoryRef, edit: (sections: Sections) => Sections) {
  if (id !== exampleId) {
    return db.transaction("rw", stories, async () => {
      const story = await stories.get(id);
      if (!story) return undefined;
      const sections = edit(story.sections);
      if (sections === story.sections) return undefined;
      await stories.put({ ...story, sections });
      return sections;
    });
  }
  return db.transaction("rw", settings, async () => {
    const saved = await readSettings();
    const current = example(saved);
    if (current.resetId !== resetId) return undefined;
    const sections = edit(current.sections);
    if (sections === current.sections) return undefined;
    await settings.put({ ...saved, exampleSections: sections });
    return sections;
  });
}

/** Brings back the example's original title and sections. The active story stays the same. */
export function resetExample() {
  return db.transaction("rw", settings, async () => {
    const { activeStoryId } = await readSettings();
    await settings.put({
      id: "settings",
      ...(activeStoryId && { activeStoryId }),
      exampleResetId: crypto.randomUUID(),
    });
  });
}
