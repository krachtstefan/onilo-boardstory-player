import { Dexie } from "dexie";
import type { Sections } from "./section-editing";
import type { LibraryStory } from "./story-library";
import type { StoredSubmission } from "./submission-store";

/*
 * The one database of this browser. `story-library.ts` and `submission-store.ts` read and write it.
 * Videos, stills and recordings have their own tables, so a list or an edit never reads them.
 */

/** There is one row. Without `activeStoryId` the example is active. */
export type Settings = {
  id: "settings";
  activeStoryId?: string;
  /** The example's own title and sections, each only stored once a teacher has changed it. */
  exampleTitle?: string;
  exampleSections?: Sections;
  exampleResetId?: string;
};

export const db = new Dexie("onilo-boardstories");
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
// Only adds tables. Everything else stays as it is.
db.version(3).stores({ submissions: "id, storyId, createdAt", recordings: "id" });

export const stories = db.table<LibraryStory & { createdAt: number }, string>("stories");
// The ids of videos and stills are those of the stories.
export const videos = db.table<{ id: string; video: Blob }, string>("videos");
export const stills = db.table<{ id: string; still: Blob }, string>("stills");
export const settings = db.table<Settings, string>("settings");
export const submissions = db.table<StoredSubmission, string>("submissions");
/** The students' voices. The ids are those of the submissions. */
export const recordings = db.table<{ id: string; audio: Blob }, string>("recordings");
