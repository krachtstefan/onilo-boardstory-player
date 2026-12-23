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
 * Plays one passage and counts in recording time, starting at zero. Turn `active` off to leave the
 * player alone, for example while the student is still listening or recording.
 *
 * Vidstack's `clipStartTime` and `clipEndTime` would reload the video and count in story time,
 * which is wrong at 0.75×. So the player keeps the whole story and this hook maps the times.
 */
export function usePassagePlayback(passage: Passage, active = true) {
  const { start, end } = passage;
  const player = useMediaPlayer();
  const remote = useMediaRemote();
  const canPlay = useMediaState("canPlay");
  const paused = useMediaState("paused");
  const currentTime = useMediaState("currentTime");
  const duration = active ? passageDuration(passage) : 0;
  const elapsed = active ? elapsedAt(passage, currentTime) : 0;

  useEffect(() => {
    if (active && canPlay && player) pauseAndSeek(player, start);
  }, [active, canPlay, player, start]);

  useEffect(() => {
    if (active && !paused && currentTime >= end) remote.pause();
  }, [active, currentTime, end, paused, remote]);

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
