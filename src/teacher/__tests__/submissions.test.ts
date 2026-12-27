import type { AssessmentLevel, StoredSubmission } from "@/submission-store";
import { expect, test } from "vite-plus/test";
import {
  type SubmissionFilters,
  filterSubmissions,
  noFilters,
  submittedStories,
} from "../submissions";

const submission = (
  id: string,
  storyTitle: string,
  name: string,
  level?: AssessmentLevel,
): StoredSubmission => ({
  id,
  // Two stories can share a title, so the id decides.
  storyId: `story-of-${id}`,
  storyTitle,
  animal: "cat",
  name,
  passageLabel: "Abschnitt 1",
  start: 0,
  end: 10,
  speed: 1,
  levels: [],
  audioType: "audio/webm",
  createdAt: 1_798_300_000_000,
  ...(level && { assessment: { level, note: "" } }),
});

const submissions = [
  submission("leni-2", "Der Drache im Schulgarten", "Leni"),
  submission("emil-1", "Der Drache im Schulgarten", "Emil", "good"),
  submission("leni-1", "Eine Laterne für Mila", "Leni", "practise"),
];

const ids = (filters: Partial<SubmissionFilters>) =>
  filterSubmissions(submissions, { ...noFilters, ...filters }).map(({ id }) => id);

test("search matches names and titles in any case and word order", () => {
  expect(ids({ query: "LENI" })).toEqual(["leni-2", "leni-1"]);
  expect(ids({ query: "drache emil" })).toEqual(["emil-1"]);
  expect(ids({ query: "  " })).toHaveLength(submissions.length);
});

test("filters combine with the search", () => {
  expect(ids({ status: "open" })).toEqual(["leni-2"]);
  expect(ids({ status: "practise", query: "leni" })).toEqual(["leni-1"]);
  expect(ids({ storyId: "story-of-leni-1" })).toEqual(["leni-1"]);
  expect(ids({ storyId: "story-of-leni-1", status: "good" })).toEqual([]);
});

test("a renamed story is one choice, with its newest title", () => {
  const renamed = [
    { ...submission("c", "Eine Laterne für Mila", "Leni"), storyId: "lantern" },
    { ...submission("b", "Der kleine Drache", "Emil"), storyId: "dragon" },
    { ...submission("a", "Der Drache", "Emil"), storyId: "dragon" },
  ];
  expect(submittedStories(renamed)).toEqual([
    { id: "dragon", title: "Der kleine Drache" },
    { id: "lantern", title: "Eine Laterne für Mila" },
  ]);
});
