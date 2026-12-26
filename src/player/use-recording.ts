import type { MediaPlayerInstance } from "@vidstack/react";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";
import type { PlaybackSpeed } from "@/playback-speed";
import { idle, transition } from "./attempt";
import { videoOf } from "./exact-time";
import { willAsk } from "./microphone";
import { createMeter } from "./microphone-meter";
import { type RunningTake, startTake } from "./take";
import { pauseAndSeek } from "./use-passage-playback";

/** Seconds before the end of the story in which there is nothing left to read. */
const NEAR_END = 1;

/**
 * A student's attempt from the first press to the submission. The reducer decides what happens, and
 * the effects here only do what its phase asks for. Keep this above the player, so a take survives
 * when the video has to load again.
 */
export function useRecording(player: MediaPlayerInstance | null) {
  const [{ attempt, announcement }, send] = useReducer(transition, {
    attempt: idle,
    announcement: "",
  });
  const [meter] = useState(createMeter);
  const running = useRef<RunningTake>(null);
  const video = () => player && videoOf(player);

  const requesting = attempt.phase === "requesting" ? attempt : null;
  const checking = requesting?.step === "checking" ? requesting.id : null;
  useEffect(() => {
    if (!checking) return undefined;
    let active = true;
    void willAsk().then((asks) => active && send({ type: asks ? "asking" : "allowed" }));
    return () => {
      active = false;
    };
  }, [checking]);

  const isRunning =
    requesting?.step === "opening" ||
    attempt.phase === "recording" ||
    attempt.phase === "finalizing";
  const session = isRunning && "id" in attempt ? attempt.id : null;
  const begin = useEffectEvent(() => {
    const element = video();
    if (!element || !("start" in attempt)) {
      send({ type: "failed", problem: "failed" });
      return null;
    }
    meter.clear();
    const { id, start, speed } = attempt;
    return startTake({
      id,
      start,
      speed,
      video: element,
      send,
      onLevel: (level) => meter.add(level),
    });
  });
  useEffect(() => {
    if (!session) return undefined;
    const take = begin();
    running.current = take;
    // Every way out of a take ends here: cancelled, finished, failed or gone to another page.
    return () => {
      running.current = null;
      take?.release();
    };
  }, [session]);

  // Only for a new attempt, not when the player is replaced later.
  const goTo = useEffectEvent((time: number) => player && pauseAndSeek(player, time));
  useEffect(() => {
    if (attempt.phase !== "idle" || attempt.returnTo === null) return undefined;
    return goTo(attempt.returnTo) ?? undefined;
  }, [attempt]);

  return {
    attempt,
    announcement,
    send,
    meter,
    /** Starts at the current position. At the end of the story that is the beginning. */
    start(speed: PlaybackSpeed) {
      const element = video();
      if (!element) {
        send({ type: "failed", problem: "failed" });
        return;
      }
      element.pause();
      const { currentTime: from, duration } = element;
      const start = from >= duration - NEAR_END ? 0 : from;
      send({ type: "start", id: crypto.randomUUID(), from, start, speed });
    },
    /** The same passage and speed again. */
    retry() {
      video()?.pause();
      send({ type: "retry", id: crypto.randomUUID() });
    },
    stop: () => running.current?.stop(),
  };
}

export type Recording = ReturnType<typeof useRecording>;
