import type { PlaybackSpeed } from "./player/playback-speed";

/** A completed recording. Start and end are positions in the story, in seconds. */
export type Passage = { start: number; end: number; speed: PlaybackSpeed };

export function passageDuration({ start, end, speed }: Passage) {
  if (!(end > start)) throw new RangeError("A recording must end after it starts.");
  return (end - start) / speed;
}

/** Recording time starts at zero and advances at the student's natural speaking speed. */
export function elapsedAt(passage: Passage, storyTime: number) {
  const elapsed = (storyTime - passage.start) / passage.speed;
  return Math.min(Math.max(elapsed, 0), passageDuration(passage));
}

export function storyTimeAt(passage: Passage, elapsed: number) {
  if (elapsed >= passageDuration(passage)) return passage.end;
  return passage.start + Math.max(0, elapsed) * passage.speed;
}
