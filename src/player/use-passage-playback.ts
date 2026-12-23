import {
  type MediaPlayerInstance,
  useMediaPlayer,
  useMediaRemote,
  useMediaState,
} from "@vidstack/react";
import { useEffect } from "react";
import { type Passage, elapsedAt, passageDuration, storyTimeAt } from "@/passage";

/** A seek can land just before its target, and playback can stop just before the end. */
const TOLERANCE = 0.1;

/**
 * Stops playback and moves to `time`. Vidstack drops a pause event that arrives while a seek is
 * loading and then shows a paused video as playing, so the seek has to wait for the pause.
 */
export function pauseAndSeek(player: MediaPlayerInstance, time: number) {
  const seek = () => {
    player.currentTime = time;
  };
  if (player.paused) {
    seek();
    return;
  }
  player.addEventListener("pause", seek, { once: true });
  void player.pause();
}

/**
 * Plays one passage and counts in recording time, starting at zero.
 *
 * Vidstack's `clipStartTime` and `clipEndTime` would reload the video and count in story time,
 * which is wrong at 0.75×. So the player keeps the whole story and this hook maps the times.
 */
export function usePassagePlayback(passage: Passage | null) {
  const player = useMediaPlayer();
  const remote = useMediaRemote();
  const canPlay = useMediaState("canPlay");
  const paused = useMediaState("paused");
  const currentTime = useMediaState("currentTime");

  useEffect(() => {
    if (passage && canPlay && player) pauseAndSeek(player, passage.start);
  }, [canPlay, player, passage]);

  useEffect(() => {
    if (passage && !paused && currentTime >= passage.end) remote.pause();
  }, [currentTime, passage, paused, remote]);

  if (!passage) return null;
  const { start, end } = passage;
  const duration = passageDuration(passage);
  const elapsed = elapsedAt(passage, currentTime);

  const seek = (seconds: number) => remote.seek(storyTimeAt(passage, seconds));

  const toggle = () => {
    if (!paused) {
      remote.pause();
      return;
    }
    if (currentTime < start - TOLERANCE || currentTime >= end - TOLERANCE) remote.seek(start);
    remote.play();
  };

  return { duration, elapsed, playing: !paused, seek, toggle };
}
