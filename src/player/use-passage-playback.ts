import {
  type MediaPlayerInstance,
  type MediaRemoteControl,
  useMediaPlayer,
  useMediaState,
} from "@vidstack/react";
import { useEffect } from "react";
import { type Passage, elapsedAt, passageDuration, storyTimeAt } from "@/passage";
import { type Clock, exactTime, videoOf } from "./exact-time";

/** A seek can land just before its target, and playback can stop just before the end. */
const TOLERANCE = 0.1;

/**
 * Stops playback and then calls `seek`. Vidstack drops a pause event that arrives while a seek is
 * loading and then shows a paused video as playing, so the seek has to wait for the pause.
 * Returns a function that cancels a seek still waiting.
 */
export function pauseBefore(player: MediaPlayerInstance, seek: () => void) {
  if (player.paused) {
    seek();
    return () => {};
  }
  player.addEventListener("pause", seek, { once: true });
  void player.pause();
  return () => player.removeEventListener("pause", seek);
}

/** Stops playback and moves to `time`. Returns a function that cancels a seek still waiting. */
export function pauseAndSeek(player: MediaPlayerInstance, time: number) {
  return pauseBefore(player, () => {
    // Vidstack drops a seek to where it believes the video is, and that can be a moment old.
    const target = videoOf(player) ?? player;
    target.currentTime = time;
  });
}

/**
 * Moves to the start of a passage and stops playback at its end. Does nothing without a passage.
 *
 * Vidstack's `clipStartTime` and `clipEndTime` would reload the video and count in story time,
 * which is wrong at 0.75×. So the player keeps the whole story and `passageControls` maps the times.
 */
export function usePassageBounds(passage: Passage | null) {
  const player = useMediaPlayer();
  const canPlay = useMediaState("canPlay");
  // Compare the times, not the object: an equal passage loaded again must not restart playback.
  const start = passage?.start;
  const end = passage?.end;

  useEffect(() => {
    if (start === undefined || end === undefined || !canPlay || !player) return undefined;
    const cancelSeek = pauseAndSeek(player, start);
    const stopWatching = player.subscribe((state) => {
      if (state.paused || state.currentTime < end) return;
      // Right after a seek back to the start, `state` can still be at the end.
      if (exactTime(player) >= end) void player.pause();
    });
    return () => {
      stopWatching();
      cancelSeek();
    };
  }, [canPlay, player, start, end]);
}

/** Controls for one passage that count in recording time, starting at zero. */
export function passageControls(
  passage: Passage,
  {
    player,
    currentTime,
    paused,
    remote,
  }: {
    player: Clock | null;
    currentTime: number;
    paused: boolean;
    remote: Pick<MediaRemoteControl, "play" | "pause" | "seek">;
  },
) {
  const { start, end } = passage;
  return {
    duration: passageDuration(passage),
    elapsed: elapsedAt(passage, currentTime),
    playing: !paused,
    seek: (seconds: number) => remote.seek(storyTimeAt(passage, seconds)),
    toggle: () => {
      if (!paused) {
        remote.pause();
        return;
      }
      const time = player ? exactTime(player) : currentTime;
      if (time < start - TOLERANCE || time >= end - TOLERANCE) remote.seek(start);
      remote.play();
    },
  };
}
