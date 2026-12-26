import type { Animal } from "./components/student-avatar";
import { db, recordings, submissions, videos } from "./database";
import type { Passage } from "./passage";
import { exampleId } from "./story-library";

/** What students have submitted in this browser. */
export type StoredSubmission = Passage & {
  id: string;
  /** The title and video stay available even when the story leaves the library. */
  storyId: string;
  storyTitle: string;
  animal: Animal;
  name: string;
  /** Milliseconds since 1970. */
  createdAt: number;
  /** Kept as submitted, so it stays right when a teacher changes the sections later. */
  passageLabel: string;
  /** Loudness across the recording, from 0 to 1. */
  levels: readonly number[];
  audioType: string;
};

/**
 * Stores a submission together with its audio, or neither. The id belongs to the take, so a second
 * attempt to submit the same take can't add another submission.
 */
export function saveSubmission({
  audio,
  video,
  ...submission
}: Omit<StoredSubmission, "createdAt" | "audioType"> & { audio: Blob; video: string | Blob }) {
  return db.transaction("rw", submissions, recordings, videos, async () => {
    const id = submission.storyId;
    // Another tab may have deleted the upload since the player opened. Only restore its video.
    if (id !== exampleId && !(await videos.where("id").equals(id).count())) {
      if (!(video instanceof Blob)) throw new Error("Missing uploaded video");
      await videos.add({ id, video });
    }
    await Promise.all([
      submissions.put({ ...submission, createdAt: Date.now(), audioType: audio.type }),
      recordings.put({ id: submission.id, audio }),
    ]);
  });
}
