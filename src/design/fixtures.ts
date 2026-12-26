import { exampleStory } from "@/example-story";
import type { Passage } from "@/passage";
import type { Submission } from "@/teacher/submissions";

/** Opened by the "Bewertung" screen, because it already has a level and a note. */
export const assessedSubmissionId = "leni-2";

/** Used when a screen opens directly, without a recording made a moment ago. */
export const demoPassage: Passage = { start: 98, end: 140, speed: 1 };

/** Bar heights from the mockups, as shares of the full height. */
const share = (heights: number[], max: number) => heights.map((height) => height / max);

/** A whole recording, for the review and teacher timelines. */
export const voiceLevels = share(
  [
    4, 6, 12, 18, 14, 20, 10, 16, 8, 4, 4, 10, 18, 22, 14, 18, 12, 6, 4, 12, 20, 16, 22, 18, 10, 14,
    8, 4, 4, 4, 8, 16, 12, 20, 16, 22, 12, 18, 8, 4, 10, 14, 20, 12, 16, 6, 4, 4, 12, 18, 14, 20,
    22, 16, 10, 12, 18, 14, 8, 4, 6, 14, 20, 16, 10, 12, 6, 4,
  ],
  22,
);

const { videoUrl } = exampleStory;
const moon = { id: "moon", title: exampleStory.title, videoUrl };
const drache = { id: "drache", title: "Der Drache im Schulgarten", videoUrl };
const laterne = { id: "laterne", title: "Eine Laterne für Mila", videoUrl };
const oskar = { id: "oskar", title: "Oskar und der leise Wald", videoUrl };

/**
 * Invented students. The four other titles have no video here, so their recordings play a passage
 * of the example story with the same length.
 */
export const submissions: Submission[] = [
  {
    id: "emil-2",
    student: "Emil",
    avatar: "bird",
    story: drache,
    passageLabel: "Abschnitte 4–5",
    passage: { start: 47, end: 154, speed: 1 },
    levels: voiceLevels,
    recordedAt: "2026-12-18T09:15",
  },
  {
    id: "leni-3",
    student: "Leni",
    avatar: "rabbit",
    story: moon,
    passageLabel: "Abschnitte 49–65",
    passage: { start: 102.4, end: 137.54, speed: 0.75 },
    levels: voiceLevels,
    recordedAt: "2026-12-18T08:50",
  },
  {
    id: "jonte-2",
    student: "Jonte",
    avatar: "cat",
    story: moon,
    passageLabel: "Abschnitte 1–15",
    passage: { start: 0, end: 33, speed: 0.75 },
    levels: voiceLevels,
    recordedAt: "2026-12-17T11:05",
  },
  {
    id: assessedSubmissionId,
    student: "Leni",
    avatar: "rabbit",
    story: moon,
    passageLabel: "Abschnitte 46–80",
    passage: { start: 98, end: 174, speed: 1 },
    levels: voiceLevels,
    recordedAt: "2026-12-17T10:42",
    assessment: {
      level: "good",
      note: "Liest ruhig und deutlich. Bei „Sonnenbrille“ gestockt, das Wort noch einmal gemeinsam in Silben lesen.",
    },
  },
  {
    id: "anonymous-1",
    avatar: "turtle",
    story: laterne,
    passageLabel: "1:07–2:05",
    passage: { start: 67, end: 125, speed: 1 },
    levels: voiceLevels,
    recordedAt: "2026-12-17T10:36",
  },
  {
    id: "murmelfuchs-1",
    student: "Murmelfuchs",
    avatar: "squirrel",
    story: moon,
    passageLabel: "Abschnitte 66–80",
    passage: { start: 137.54, end: 178.5, speed: 1 },
    levels: voiceLevels,
    recordedAt: "2026-12-16T12:15",
    assessment: { level: "very-good", note: "" },
  },
  {
    id: "emil-1",
    student: "Emil",
    avatar: "bird",
    story: drache,
    passageLabel: "Abschnitte 2–3",
    passage: { start: 0, end: 151, speed: 1 },
    levels: voiceLevels,
    recordedAt: "2026-12-16T09:04",
    assessment: { level: "practise", note: "" },
  },
  {
    id: "ayla-1",
    student: "Ayla",
    avatar: "fish",
    story: oskar,
    passageLabel: "Abschnitte 4–5",
    passage: { start: 98, end: 177, speed: 1 },
    levels: voiceLevels,
    recordedAt: "2026-12-15T11:32",
    assessment: { level: "very-good", note: "" },
  },
  {
    id: "jonte-1",
    student: "Jonte",
    avatar: "cat",
    story: moon,
    passageLabel: "Abschnitte 16–31",
    passage: { start: 33, end: 66.54, speed: 0.75 },
    levels: voiceLevels,
    recordedAt: "2026-12-15T08:55",
    assessment: { level: "good", note: "" },
  },
  {
    id: "leni-1",
    student: "Leni",
    avatar: "rabbit",
    story: moon,
    passageLabel: "Abschnitte 16–24",
    passage: { start: 33, end: 51.3, speed: 0.75 },
    levels: voiceLevels,
    recordedAt: "2026-12-14T10:20",
    assessment: { level: "practise", note: "" },
  },
];

/** The last seconds of a running recording. */
export const microphoneLevels = share(
  [6, 14, 8, 2, 8, 16, 10, 20, 12, 4, 0, 6, 18, 24, 14, 20, 8, 2, 12, 22, 16],
  24,
);
