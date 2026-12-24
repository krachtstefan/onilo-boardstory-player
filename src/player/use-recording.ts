import type { MediaPlayerInstance } from "@vidstack/react";
import { useEffect, useEffectEvent, useRef } from "react";
import type { Attempt, Listening, Recording, Review } from "./attempt";

type RecordingPlayer = Pick<
  MediaPlayerInstance,
  "muted" | "volume" | "currentTime" | "play" | "pause" | "addEventListener" | "removeEventListener"
>;

/** Seconds before the end of the story in which there is nothing left to read. */
const NEAR_END = 1;

/** Where a new take starts. At the end of the story that is the beginning, as with "Abspielen". */
export function takeStart(time: number, duration: number) {
  return time >= duration - NEAR_END ? 0 : time;
}

/** Plays the story for a take while `recording` is set. Returns the function that finishes it. */
export function useRecording(
  player: RecordingPlayer | null,
  recording: Recording | null,
  change: (next: Attempt) => void,
  onNote: (message: string) => void,
) {
  // Until the seek to the start has landed, the player still reports the position before the take.
  const landed = useRef(false);

  function finish() {
    if (!recording) return;
    const { start, speed, fallback } = recording;
    const end = player && landed.current ? player.currentTime : start;
    if (end <= start) {
      change(fallback);
      return;
    }
    change({ phase: "review", passage: { start, end, speed } });
  }

  const onEnded = useEffectEvent(finish);
  const onFailure = useEffectEvent((fallback: Listening | Review) => {
    change(fallback);
    onNote("Die Aufnahme konnte nicht starten. Versuche es noch einmal.");
  });
  useEffect(() => {
    if (!player || !recording) return undefined;
    landed.current = player.currentTime === recording.start;
    return playForTake(
      player,
      recording.start,
      () => {
        landed.current = true;
      },
      () => onEnded(),
      () => onFailure(recording.fallback),
    );
  }, [player, recording]);

  return finish;
}

/** Own the player's sound for the lifetime of a take, including an unsuccessful retry. */
function playForTake(
  player: RecordingPlayer,
  start: number,
  seeked: () => void,
  ended: () => void,
  failed: () => void,
) {
  const { muted, volume } = player;
  let active = true;
  player.addEventListener("seeked", seeked);
  player.addEventListener("ended", ended);
  player.currentTime = start;
  player.muted = true;
  void player.play().catch(() => {
    if (active) failed();
  });
  return () => {
    active = false;
    player.removeEventListener("seeked", seeked);
    player.removeEventListener("ended", ended);
    void player.pause();
    player.volume = volume;
    player.muted = muted;
  };
}
