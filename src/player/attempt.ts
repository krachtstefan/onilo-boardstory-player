import type { PlaybackPolicy } from "./playback-policy";

type Policy<Phase extends PlaybackPolicy["phase"]> = Extract<PlaybackPolicy, { phase: Phase }>;

export type Listening = Policy<"listening">;
export type Review = Policy<"review">;
/** `fallback` is where the student returns when the take fails or stays empty. */
export type Recording = Policy<"recording"> & { start: number; fallback: Listening | Review };

/** Where a student is between listening and submitting. Each step is also a playback policy. */
export type Attempt = Listening | Recording | Review;
