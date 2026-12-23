/** A cue point. It starts an Abschnitt; a title also starts a chapter that later untitled sections belong to. */
export type Section = { start: number; title?: string };

export type Story = { title: string; videoUrl: string; sections: readonly Section[] };

/** Seconds into a section after which "Zurück" repeats it instead of going one further back. */
const REPEAT_AFTER = 3;
/** A seek can land a frame before its target. Without this, "Vor" would get stuck there. */
const TOLERANCE = 0.1;

/** Index of the section playing at `time`, or -1 for a story without sections. */
export function sectionIndexAt(sections: readonly Section[], time: number) {
  return sections.findLastIndex((section) => section.start <= time + TOLERANCE);
}

/** The titled stretch around `time`. Its title stays until the next titled section or the end. */
export function chapterAt(sections: readonly Section[], time: number, duration: number) {
  const index = sectionIndexAt(sections, time);
  const first = sections.slice(0, index + 1).findLast((section) => section.title);
  const next = sections.slice(index + 1).find((section) => section.title);
  return { title: first?.title, start: first?.start ?? 0, end: next?.start ?? duration };
}

/** Where "Zurück" leads, or null when there is nowhere to go. */
export function previousStart(sections: readonly Section[], time: number) {
  const index = sectionIndexAt(sections, time);
  const current = sections[index];
  if (!current || time <= 0) return null;
  if (time - current.start >= REPEAT_AFTER) return current.start;
  return sections[index - 1]?.start ?? 0;
}

/** Where "Vor" leads, or null in the last section and in stories without sections. */
export function nextStart(sections: readonly Section[], time: number) {
  return sections[sectionIndexAt(sections, time) + 1]?.start ?? null;
}
