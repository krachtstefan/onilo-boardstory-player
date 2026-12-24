import type { MediaPlayerInstance } from "@vidstack/react";
import { useEffect, useEffectEvent } from "react";
import type { Attempt, Listening, Recording, Review } from "./attempt";

type RecordingPlayer = Pick<
  MediaPlayerInstance,
  "muted" | "volume" | "currentTime" | "play" | "pause" | "addEventListener" | "removeEventListener"
>;

/** Plays the story for a take while `recording` is set. Returns the function that finishes it. */
export function useRecording(
  player: RecordingPlayer | null,
  recording: Recording | null,
  change: (next: Attempt) => void,
  onNote: (message: string) => void,
) {
  function finish() {
    if (!recording) return;
    const { start, speed, fallback } = recording;
    const end = player?.currentTime ?? start;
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
    return playForTake(
      player,
      recording.start,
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
  ended: () => void,
  failed: () => void,
) {
  const { muted, volume } = player;
  let active = true;
  player.addEventListener("ended", ended);
  player.currentTime = start;
  player.muted = true;
  void player.play().catch(() => {
    if (active) failed();
  });
  return () => {
    active = false;
    player.removeEventListener("ended", ended);
    void player.pause();
    player.volume = volume;
    player.muted = muted;
  };
}
