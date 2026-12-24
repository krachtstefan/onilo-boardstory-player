import { expect, test } from "vite-plus/test";
import {
  type AssessmentLevel,
  type Submission,
  type SubmissionFilters,
  filterSubmissions,
  noFilters,
} from "./submissions";

const submission = (
  id: string,
  title: string,
  student?: string,
  level?: AssessmentLevel,
): Submission => ({
  id,
  // Two stories can share a title, so the id decides.
  story: { id: `story-of-${id}`, title, videoUrl: "/story.mp4" },
  avatar: "cat",
  passageLabel: "Abschnitt 1",
  passage: { start: 0, end: 10, speed: 1 },
  levels: [],
  recordedAt: "2026-12-18T09:15",
  ...(student && { student }),
  ...(level && { assessment: { level, note: "" } }),
});

const submissions = [
  submission("leni-2", "Der Drache im Schulgarten", "Leni"),
  submission("emil-1", "Der Drache im Schulgarten", "Emil", "good"),
  submission("leni-1", "Eine Laterne für Mila", "Leni", "practise"),
  submission("anonymous-1", "Eine Laterne für Mila"),
];

const ids = (filters: Partial<SubmissionFilters>) =>
  filterSubmissions(submissions, { ...noFilters, ...filters }).map(({ id }) => id);

test("search matches names and titles in any case and word order", () => {
  expect(ids({ query: "LENI" })).toEqual(["leni-2", "leni-1"]);
  expect(ids({ query: "drache emil" })).toEqual(["emil-1"]);
  expect(ids({ query: "  " })).toHaveLength(submissions.length);
  expect(ids({ query: "ohne namen" })).toEqual(["anonymous-1"]);
});

test("filters combine with the search", () => {
  expect(ids({ status: "open" })).toEqual(["leni-2", "anonymous-1"]);
  expect(ids({ status: "practise", query: "leni" })).toEqual(["leni-1"]);
  expect(ids({ storyId: "story-of-leni-1" })).toEqual(["leni-1"]);
  expect(ids({ storyId: "story-of-leni-1", status: "good" })).toEqual([]);
});
