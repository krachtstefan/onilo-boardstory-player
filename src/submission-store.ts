import { liveQuery } from "dexie";
import type { Animal } from "./components/student-avatar";
import { db, recordings, stories, submissions, videos } from "./database";
import type { Passage } from "./passage";
import { exampleId } from "./story-library";

/** What teachers can say about a reading, from lowest to highest. */
export const assessmentLevels = ["practise", "good", "very-good"] as const;

export type AssessmentLevel = (typeof assessmentLevels)[number];

/** Internal. Children never see it. */
export type Assessment = { level: AssessmentLevel; note: string };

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
  /** Missing until a teacher has assessed the submission. */
  assessment?: Assessment;
};

/**
 * Stores a submission together with its audio, or neither. The id belongs to the take, so a second
 * attempt to submit the same take can't add another submission.
 */
export function saveSubmission({
  audio,
  video,
  ...submission
}: Omit<StoredSubmission, "createdAt" | "audioType" | "assessment"> & {
  audio: Blob;
  video: string | Blob;
}) {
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

/**
 * Calls back with all submissions, newest first, now and after every change, also from other tabs.
 * Reads neither voices nor videos.
 */
export function watchSubmissions(
  onChange: (submissions: readonly StoredSubmission[]) => void,
  onError: () => void,
) {
  const subscription = liveQuery(tryToRead).subscribe((rows) =>
    rows ? onChange(rows) : onError(),
  );
  return () => subscription.unsubscribe();
}

export async function readSubmissions(): Promise<readonly StoredSubmission[]> {
  return (await submissions.orderBy("createdAt").toArray()).toReversed();
}

/** A live query would hide a database that can't be opened and never answer. */
const tryToRead = () => readSubmissions().catch(() => null);

/** The student's voice. Undefined if it's missing. */
export async function loadRecording(id: string) {
  return (await recordings.get(id))?.audio;
}

/** Replaces the assessment. Fails if the submission is gone. */
export function assessSubmission(id: string, assessment: Assessment) {
  return db.transaction("rw", submissions, async () => {
    const submission = await submissions.get(id);
    if (!submission) throw new Error("Missing submission");
    await submissions.put({ ...submission, assessment });
  });
}

/**
 * Deletes a submission with its voice, or neither. An uploaded video goes with its last submission
 * if its story has already left the library.
 */
export function deleteSubmission(id: string) {
  return db.transaction("rw", submissions, recordings, stories, videos, async () => {
    const submission = await submissions.get(id);
    if (!submission) return;
    const { storyId } = submission;
    await Promise.all([submissions.delete(id), recordings.delete(id)]);
    if (storyId === exampleId) return;
    const [listed, others] = await Promise.all([
      stories.where("id").equals(storyId).count(),
      submissions.where("storyId").equals(storyId).count(),
    ]);
    if (listed === 0 && others === 0) await videos.delete(storyId);
  });
}
