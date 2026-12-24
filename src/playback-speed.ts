import { t } from "./i18n";

export const playbackSpeeds = [
  { value: 1, label: t("speed.normal") },
  { value: 0.75, label: t("speed.slower") },
] as const;

export type PlaybackSpeed = (typeof playbackSpeeds)[number]["value"];

export function speedLabel(speed: PlaybackSpeed) {
  const option = playbackSpeeds.find(({ value }) => value === speed);
  if (!option) throw new RangeError(`Unsupported playback speed: ${speed}`);
  return option.label;
}
