import type { Animal } from "./components/student-avatar";
import { db, recordings, submissions } from "./database";
import type { Passage } from "./passage";

/** What students have submitted in this browser. */
export type StoredSubmission = Passage & {
  id: string;
  /** The story can be deleted later. Its title stays, and so does its video if it still exists now. */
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
  ...submission
}: Omit<StoredSubmission, "createdAt" | "audioType"> & { audio: Blob }) {
  return db.transaction("rw", submissions, recordings, async () => {
    await Promise.all([
      submissions.put({ ...submission, createdAt: Date.now(), audioType: audio.type }),
      recordings.put({ id: submission.id, audio }),
    ]);
  });
}
