import { type MediaPlayerInstance, isVideoProvider } from "@vidstack/react";
import { pauseBefore } from "./use-passage-playback";

/*
 * Vidstack keeps seeks a tenth of a second away from both ends and reports a new time so late that
 * quick presses would count only once. These functions use the video element, which does neither.
 */

const FRAMES_PER_SECOND = 25;

export function exactTime(player: MediaPlayerInstance) {
  const { provider } = player;
  return isVideoProvider(provider) ? provider.video.currentTime : player.currentTime;
}

/** Stops playback and moves by some frames. Does nothing until the length of the video is known. */
export function stepFrames(player: MediaPlayerInstance, frames: number) {
  const { provider } = player;
  if (!isVideoProvider(provider)) return;
  const { video } = provider;
  // Otherwise the new time would be NaN. Chrome throws, and WebKit's player breaks until a reload.
  if (!Number.isFinite(video.duration)) return;
  pauseBefore(player, () => {
    const time = Math.min(
      Math.max(video.currentTime + frames / FRAMES_PER_SECOND, 0),
      video.duration,
    );
    // Floating point can end up a hair before the frame, which then shows the one before.
    video.currentTime = Math.round(time * 1e6) / 1e6;
  });
}
