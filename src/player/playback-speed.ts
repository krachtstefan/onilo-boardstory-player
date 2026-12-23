import { MEDIA_KEY_SHORTCUTS } from "@vidstack/react";

export const playbackSpeeds = [
  { value: 1, label: "Normal" },
  { value: 0.75, label: "Langsamer" },
] as const;

export type PlaybackSpeed = (typeof playbackSpeeds)[number]["value"];

export function speedLabel(speed: PlaybackSpeed) {
  return speed === 1 ? "Normal" : "Langsamer";
}

/** Vidstack's < and > shortcuts otherwise bypass the two available speeds. */
export const playerShortcuts = { ...MEDIA_KEY_SHORTCUTS, slowDown: [], speedUp: [] };
