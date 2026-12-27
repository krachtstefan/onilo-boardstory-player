import { expect, test } from "vite-plus/test";
import {
  type Attempt,
  type AttemptEvent,
  type Take,
  idle,
  next,
  takeNotices,
  transition,
} from "../attempt";

const take = (id: string, start: number, end: number, more: Partial<Take> = {}): Take => ({
  id,
  passage: { start, end, speed: 1 },
  audio: new Blob(["voice"]),
  levels: [0.5],
  storyDuration: 178.5,
  silent: false,
  ...more,
});

const start = { type: "start", id: "a", from: 60, start: 60, speed: 1 } as const;
const ready: AttemptEvent[] = [start, { type: "allowed" }, { type: "ready" }];
const first = take("a", 60, 90);
const reviewing: AttemptEvent[] = [...ready, { type: "stop" }, { type: "finished", take: first }];
const retrying: AttemptEvent[] = [
  ...reviewing,
  { type: "retry", id: "b" },
  { type: "allowed" },
  { type: "ready" },
];

const after = (...events: AttemptEvent[]) => events.reduce(next, idle);

/** What screen readers hear after the last of these events. */
const heard = (...events: AttemptEvent[]) =>
  events.reduce(transition, { attempt: idle, announcement: "" }).announcement;

test("a take goes from listening to review and submission, one event at a time", () => {
  expect(after(start)).toMatchObject({ phase: "requesting", step: "checking", previous: null });
  expect(after(start, { type: "asking" })).toMatchObject({
    phase: "requesting",
    step: "explaining",
  });
  expect(after(start, { type: "asking" }, { type: "allowed" })).toMatchObject({
    phase: "requesting",
    step: "opening",
  });
  expect(after(...ready)).toMatchObject({ phase: "recording", id: "a", start: 60, silent: false });
  expect(after(...ready, { type: "stop" })).toMatchObject({ phase: "finalizing" });
  expect(after(...reviewing)).toEqual({ phase: "reviewing", take: first, notices: [] });
  expect(after(...reviewing, { type: "submit" })).toEqual({ phase: "saving", take: first });
  expect(after(...reviewing, { type: "submit" }, { type: "saved" })).toEqual({
    phase: "idle",
    returnTo: 60,
    notices: [],
  });
});

test("the countdown is shown and announced until the take runs, and starts over for the next one", () => {
  const counting: AttemptEvent[] = [
    start,
    { type: "allowed" },
    { type: "counting", count: 3 },
    { type: "counting", count: 2 },
  ];
  expect(after(start, { type: "allowed" })).toMatchObject({ countdown: null });
  expect(after(...counting)).toMatchObject({ phase: "requesting", id: "a", countdown: 2 });
  expect(heard(...counting)).toBe("2");
  expect(heard(...counting, { type: "cancel" })).toBe("");
  expect(after(...counting, { type: "ready" })).not.toHaveProperty("countdown");
  expect(after(...reviewing, { type: "retry", id: "b" })).toMatchObject({ countdown: null });
});

test("“Du nimmst auf” is only announced once the take runs", () => {
  expect(heard(start)).toBe("");
  expect(heard(start, { type: "asking" }, { type: "allowed" })).toBe("");
  expect(heard(...ready)).toBe("Du nimmst auf");
});

test.each(["blocked", "missing", "busy", "failed"] as const)(
  "a first take that can't start (%s) returns to where the child was and says why",
  (problem) => {
    const events: AttemptEvent[] = [{ ...start, from: 178, start: 0 }, { type: "allowed" }];
    expect(after(...events, { type: "failed", problem })).toEqual({
      phase: "idle",
      returnTo: 178,
      notices: [problem],
    });
  },
);

test("a take can be cancelled before it runs, but not while it does", () => {
  const steps: AttemptEvent[][] = [[], [{ type: "asking" }], [{ type: "allowed" }]];
  for (const waiting of steps) {
    expect(after(start, ...waiting, { type: "cancel" })).toMatchObject({
      phase: "idle",
      returnTo: 60,
      notices: [],
    });
  }
  expect(after(...ready, { type: "cancel" })).toMatchObject({ phase: "recording" });
});

test.each(["stalled", "disconnected", "paused", "hidden"] as const)(
  "an interruption (%s) keeps the part up to there and says why it ended",
  (reason) => {
    const events: AttemptEvent[] = [...ready, { type: "interrupted", reason }];
    expect(after(...events)).toMatchObject({ phase: "finalizing", reason });
    const kept = take("a", 60, 72);
    expect(after(...events, { type: "finished", take: kept })).toEqual({
      phase: "reviewing",
      take: kept,
      notices: [reason, "partKept"],
    });
    expect(heard(...events, { type: "finished", take: kept })).toMatch(
      /^Die Aufnahme ist zu Ende, weil .*anhören\.$/,
    );
  },
);

test("a first take under one second is dropped, also when it was interrupted", () => {
  const short = take("a", 60, 60.9);
  expect(after(...ready, { type: "stop" }, { type: "finished", take: short })).toEqual({
    phase: "idle",
    returnTo: 60,
    notices: [],
  });
  expect(heard(...ready, { type: "stop" }, { type: "finished", take: short })).toBe(
    "Die Aufnahme war zu kurz.",
  );
  expect(
    after(...ready, { type: "interrupted", reason: "hidden" }, { type: "finished", take: short }),
  ).toMatchObject({ phase: "idle", notices: ["hidden"] });
});

test("a take that stops before the video has moved is too short, not broken", () => {
  const empty = take("a", 60, 60, { audio: new Blob([]) });
  expect(after(...ready, { type: "stop" }, { type: "finished", take: empty })).toMatchObject({
    phase: "idle",
    notices: [],
  });
});

test("one second counts in recording time, not in story time", () => {
  const slow = { ...first, passage: { start: 60, end: 60.8, speed: 0.75 } } as const;
  expect(after(...ready, { type: "stop" }, { type: "finished", take: slow })).toMatchObject({
    phase: "reviewing",
  });
});

test("a take without any audio reports a failure", () => {
  const empty = take("a", 60, 70, { audio: new Blob([]) });
  expect(after(...ready, { type: "stop" }, { type: "finished", take: empty })).toMatchObject({
    phase: "idle",
    notices: ["failed"],
  });
});

test("a silent take can still be submitted, and the child is told", () => {
  const silent = take("a", 60, 70, { silent: true });
  const events: AttemptEvent[] = [...ready, { type: "stop" }, { type: "finished", take: silent }];
  expect(after(...events)).toMatchObject({ phase: "reviewing", notices: ["silent"] });
  expect(heard(...events)).toContain("Wir konnten dich nicht hören.");
  expect(after(...events, { type: "submit" })).toMatchObject({ phase: "saving" });
});

test("an interrupted silent take says both", () => {
  const silent = take("a", 60, 70, { silent: true });
  expect(
    after(
      ...ready,
      { type: "interrupted", reason: "disconnected" },
      { type: "finished", take: silent },
    ),
  ).toMatchObject({ notices: ["disconnected", "partKept", "silent"] });
});

test("“Nochmal” keeps start and speed, and the old take until the new one is long enough", () => {
  expect(after(...retrying)).toMatchObject({
    phase: "recording",
    id: "b",
    start: 60,
    speed: 1,
    previous: first,
  });
  const second = take("b", 60, 61);
  expect(after(...retrying, { type: "stop" }, { type: "finished", take: second })).toEqual({
    phase: "reviewing",
    take: second,
    notices: [],
  });
});

test("a failed, cancelled or short “Nochmal” brings back the old take without announcing a new one", () => {
  const back: [AttemptEvent[], string[], string][] = [
    [[{ type: "failed", problem: "busy" }], ["busy"], ""],
    [[{ type: "cancel" }], [], ""],
  ];
  for (const [events, notices, announcement] of back) {
    const waiting: AttemptEvent[] = [...reviewing, { type: "retry", id: "b" }, { type: "allowed" }];
    expect(after(...waiting, ...events)).toEqual({ phase: "reviewing", take: first, notices });
    expect(heard(...waiting, ...events)).toBe(announcement);
  }
  const short: AttemptEvent[] = [
    ...retrying,
    { type: "stop" },
    { type: "finished", take: take("b", 60, 60.5) },
  ];
  expect(after(...short)).toEqual({ phase: "reviewing", take: first, notices: [] });
  expect(heard(...short)).toBe("Die Aufnahme war zu kurz. Deine letzte Aufnahme ist noch da.");
});

test("an interrupted short retry never promises playback of the discarded part", () => {
  const events: AttemptEvent[] = [
    ...retrying,
    { type: "interrupted", reason: "hidden" },
    { type: "finished", take: take("b", 60, 60.5) },
  ];
  const reason = "Die Aufnahme ist zu Ende, weil du die Seite verlassen hast.";
  expect(after(...events)).toMatchObject({ phase: "reviewing", take: first });
  expect(takeNotices(after(...events))).toEqual([reason]);
  expect(heard(...events)).toBe(
    `${reason} Die Aufnahme war zu kurz. Deine letzte Aufnahme ist noch da.`,
  );
});

test("a silent microphone changes the status and back, and says so once", () => {
  const silent: AttemptEvent[] = [...ready, { type: "hearing", heard: false }];
  expect(after(...silent)).toMatchObject({ phase: "recording", silent: true });
  expect(heard(...silent)).toBe("Ich höre dich nicht");
  // Stopping doesn't bring the voice back.
  expect(after(...silent, { type: "stop" })).toMatchObject({ phase: "finalizing", silent: true });
  const again: AttemptEvent[] = [...silent, { type: "hearing", heard: true }];
  expect(after(...again)).toMatchObject({ phase: "recording", silent: false });
  expect(heard(...again)).toBe("Du nimmst auf");
  const recording = after(...ready);
  expect(next(recording, { type: "hearing", heard: true })).toBe(recording);
});

test("“Löschen” returns to the start of the passage", () => {
  expect(after(...reviewing, { type: "discard" })).toEqual({
    phase: "idle",
    returnTo: 60,
    notices: [],
  });
});

test("a failed write keeps the take, and the next try can work", () => {
  const failed: AttemptEvent[] = [...reviewing, { type: "submit" }, { type: "notSaved" }];
  expect(after(...failed)).toEqual({ phase: "reviewing", take: first, notices: ["notSaved"] });
  expect(after(...failed, { type: "submit" }, { type: "saved" })).toMatchObject({ phase: "idle" });
});

test("a second submission can't start while the first is being saved", () => {
  const saving = after(...reviewing, { type: "submit" });
  expect(next(saving, { type: "submit" })).toBe(saving);
  expect(next(saving, { type: "discard" })).toBe(saving);
});

test("closing a message leaves everything else alone, without another jump", () => {
  const problem = after(start, { type: "allowed" }, { type: "failed", problem: "blocked" });
  expect(next(problem, { type: "dismiss" })).toEqual({
    phase: "idle",
    returnTo: null,
    notices: [],
  });
  const silent = take("a", 60, 70, { silent: true });
  expect(
    after(...ready, { type: "stop" }, { type: "finished", take: silent }, { type: "dismiss" }),
  ).toEqual({ phase: "reviewing", take: silent, notices: [] });
});

test("an event that doesn't belong to a phase changes nothing", () => {
  const phases: Attempt[] = [
    idle,
    after(start),
    after(...ready),
    after(...ready, { type: "stop" }),
    after(...reviewing),
    after(...reviewing, { type: "submit" }),
  ];
  const strays: Record<Attempt["phase"], AttemptEvent[]> = {
    idle: [
      { type: "counting", count: 3 },
      { type: "ready" },
      { type: "stop" },
      { type: "retry", id: "b" },
      { type: "submit" },
    ],
    requesting: [start, { type: "stop" }, { type: "finished", take: first }, { type: "submit" }],
    recording: [start, { type: "ready" }, { type: "finished", take: first }, { type: "submit" }],
    finalizing: [
      start,
      { type: "stop" },
      { type: "interrupted", reason: "hidden" },
      { type: "cancel" },
    ],
    reviewing: [start, { type: "stop" }, { type: "ready" }, { type: "saved" }],
    saving: [start, { type: "retry", id: "b" }, { type: "dismiss" }],
  };
  for (const attempt of phases) {
    for (const event of strays[attempt.phase]) expect(next(attempt, event)).toBe(attempt);
  }
});
