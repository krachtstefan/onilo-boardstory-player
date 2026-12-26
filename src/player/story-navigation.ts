import { type StoryPosition, positionAt } from "@/sections";
import type { MediaPlayerInstance, MediaRemoteControl } from "@vidstack/react";
import { exactTime } from "./exact-time";

type Destination = "previous" | "next" | "previousChapter" | "nextChapter";

export function jumpTo(
  player: MediaPlayerInstance,
  remote: MediaRemoteControl,
  { sections, duration }: StoryPosition,
  destination: Destination,
) {
  // On the second press the first seek may still be in flight.
  const target = positionAt(sections, exactTime(player), duration)[destination];
  if (target) remote.seek(target.start);
}
