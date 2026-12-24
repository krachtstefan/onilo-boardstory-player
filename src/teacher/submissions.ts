import { t } from "@/i18n";
import type { Passage } from "@/passage";
import type { Story } from "@/sections";
import type { Animal } from "./student-avatar";

export const assessmentLevels = [
  { value: "practise", label: t("assessment.practise") },
  { value: "good", label: t("assessment.good") },
  { value: "very-good", label: t("assessment.veryGood") },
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
      `${submission.student ?? t("recordings.noName")} ${submission.story.title}`.toLocaleLowerCase(
        "de",
      );
    return (
      words.every((word) => text.includes(word)) &&
      (status === "all" || (submission.assessment?.level ?? "open") === status) &&
      (storyId === "" || submission.story.id === storyId)
    );
  });
}

export function levelLabel(level: AssessmentLevel) {
  const option = assessmentLevels.find(({ value }) => value === level);
  if (!option) throw new RangeError(`Unsupported assessment level: ${level}`);
  return option.label;
}

export function recordingTitle({ student }: Submission) {
  return student ? t("recordings.titleWithName", { student }) : t("recordings.titleWithoutName");
}

const date = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" });
const time = new Intl.DateTimeFormat("de-DE", { timeStyle: "short" });

export function recordedOn({ recordedAt }: Submission) {
  const moment = new Date(recordedAt);
  return { date: date.format(moment), time: t("time.clock", { time: time.format(moment) }) };
}
