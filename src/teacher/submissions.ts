import { t } from "@/i18n";
import { type AssessmentLevel, type StoredSubmission, assessmentLevels } from "@/submission-store";

const levelLabels: Record<AssessmentLevel, string> = {
  practise: t("assessment.practise"),
  good: t("assessment.good"),
  "very-good": t("assessment.veryGood"),
};

export const levelOptions = assessmentLevels.map((value) => ({ value, label: levelLabels[value] }));

export type SubmissionFilters = {
  query: string;
  status: "all" | "open" | AssessmentLevel;
  /** A story id, or an empty string for all stories. */
  storyId: string;
};

export const noFilters: SubmissionFilters = { query: "", status: "all", storyId: "" };

export function filterSubmissions(
  submissions: readonly StoredSubmission[],
  { query, status, storyId }: SubmissionFilters,
) {
  const words = query.toLocaleLowerCase("de").split(/\s+/).filter(Boolean);
  return submissions.filter((submission) => {
    const text = `${submission.name} ${submission.storyTitle}`.toLocaleLowerCase("de");
    return (
      words.every((word) => text.includes(word)) &&
      (status === "all" || (submission.assessment?.level ?? "open") === status) &&
      (storyId === "" || submission.storyId === storyId)
    );
  });
}

/** The stories someone has read, by title. A renamed one has the title of its newest submission. */
export function submittedStories(newestFirst: readonly StoredSubmission[]) {
  const titles = new Map(
    newestFirst.toReversed().map(({ storyId, storyTitle }) => [storyId, storyTitle]),
  );
  return [...titles]
    .map(([id, title]) => ({ id, title }))
    .toSorted((a, b) => a.title.localeCompare(b.title, "de"));
}

export function levelLabel(level: AssessmentLevel) {
  return levelLabels[level];
}

export const recordingTitle = ({ name }: Pick<StoredSubmission, "name">) =>
  t("recordings.recordingOf", { name });

const date = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" });
const time = new Intl.DateTimeFormat("de-DE", { timeStyle: "short" });

export function recordedOn({ createdAt }: Pick<StoredSubmission, "createdAt">) {
  return { date: date.format(createdAt), time: t("time.clock", { time: time.format(createdAt) }) };
}
