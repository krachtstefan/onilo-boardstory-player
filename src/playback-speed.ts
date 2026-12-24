export const playbackSpeeds = [
  { value: 1, label: "Normal" },
  { value: 0.75, label: "Langsamer" },
] as const;

export type PlaybackSpeed = (typeof playbackSpeeds)[number]["value"];

export function speedLabel(speed: PlaybackSpeed) {
  const option = playbackSpeeds.find(({ value }) => value === speed);
  if (!option) throw new RangeError(`Unsupported playback speed: ${speed}`);
  return option.label;
}
