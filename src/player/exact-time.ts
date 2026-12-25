import { type MediaPlayerInstance, isVideoProvider } from "@vidstack/react";

export type Clock = Pick<MediaPlayerInstance, "provider" | "currentTime">;

/**
 * The time the video is at or on its way to. Vidstack's `currentTime` can be up to 150 ms behind,
 * because it reports only the first of several quick seeks right away.
 */
export function exactTime(player: Clock) {
  const { provider } = player;
  return isVideoProvider(provider) ? provider.video.currentTime : player.currentTime;
}
