import type { Passage } from "@/passage";
import type { Story } from "@/sections";
import type { Animal } from "./student-avatar";

export const assessmentLevels = [
  { value: "practise", label: "Noch üben" },
  { value: "good", label: "Gut" },
  { value: "very-good", label: "Sehr gut" },
] as const;

export type AssessmentLevel = (typeof assessmentLevels)[number]["value"];
export type Assessment = { level: AssessmentLevel; note: string };

type SubmittedStory = Pick<Story, "title" | "videoUrl"> & { id: string };

export type Submission = {
  id: string;
  /** Children may submit without a name. */
  student?: string;
  avatar: Animal;
  /** The story as it was when the student read it. */
  story: SubmittedStory;
  /** Kept as submitted, so it stays right when a teacher changes the sections later. */
  passageLabel: string;
  passage: Passage;
  /** Loudness across the recording, from 0 to 1. */
  levels: readonly number[];
  /** Local time without a zone, for example "2026-12-18T09:15". */
  recordedAt: string;
  assessment?: Assessment;
};

export type SubmissionFilters = {
  query: string;
  status: "all" | "open" | AssessmentLevel;
  /** A story id, or an empty string for all stories. */
  storyId: string;
};

export const noFilters: SubmissionFilters = { query: "", status: "all", storyId: "" };

export function filterSubmissions(
  submissions: readonly Submission[],
  { query, status, storyId }: SubmissionFilters,
) {
  const words = query.toLocaleLowerCase("de").split(/\s+/).filter(Boolean);
  return submissions.filter((submission) => {
    const text =
      `${submission.student ?? "Ohne Namen"} ${submission.story.title}`.toLocaleLowerCase("de");
    return (
      words.every((word) => text.includes(word)) &&
      (status === "all" || (submission.assessment?.level ?? "open") === status) &&
      (storyId === "" || submission.story.id === storyId)
    );
  });
}

export function levelLabel(level: AssessmentLevel) {
  return assessmentLevels.find(({ value }) => value === level)?.label;
}

export function recordingTitle({ student }: Submission) {
  return student ? `Aufnahme von ${student}` : "Aufnahme ohne Namen";
}

const date = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" });
const time = new Intl.DateTimeFormat("de-DE", { timeStyle: "short" });

export function recordedOn({ recordedAt }: Submission) {
  const moment = new Date(recordedAt);
  return { date: date.format(moment), time: `${time.format(moment)} Uhr` };
}
