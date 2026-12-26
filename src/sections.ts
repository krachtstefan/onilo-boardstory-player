/** A cue point. It starts an Abschnitt; a title also starts a chapter that later untitled sections belong to. */
export type Section = { start: number; title?: string };

export type Story = { title: string; videoUrl: string; sections: readonly Section[] };

/** Seconds into a section after which "Zurück" repeats it instead of going one further back. */
const REPEAT_AFTER = 3;
/**
 * Browsers round the time after a seek. Chrome reports 133.17 as 133.169998. Without a tolerance,
 * "Vor" would get stuck there. Half a millisecond is far more than that and far less than a frame.
 */
const SEEK_ROUNDING = 0.0005;

/** One snapshot for the heading, timeline and jump buttons. Untitled sections inherit the last title. */
export function positionAt(sections: readonly Section[], time: number, duration: number) {
  let index = -1;
  let chapter = -1;
  let previousChapter = -1;
  let nextChapter = -1;
  for (const [i, section] of sections.entries()) {
    if (section.start <= time + SEEK_ROUNDING) {
      index = i;
      if (section.title) {
        // An untitled opening is still reachable from the first named chapter.
        if (i > 0) previousChapter = Math.max(0, chapter);
        chapter = i;
      }
    } else if (section.title) {
      nextChapter = i;
      break;
    }
  }

  function destination(i: number) {
    const section = sections[i];
    return section ? { start: section.start, number: i + 1 } : null;
  }
  const current = sections[index];
  const first = sections[chapter];
  const repeat = current && time >= current.start + REPEAT_AFTER;
  return {
    time,
    duration,
    sections,
    index,
    chapter: {
      title: first?.title,
      start: first?.start ?? 0,
      end: sections[nextChapter]?.start ?? duration,
    },
    previousChapter: destination(previousChapter),
    nextChapter: destination(nextChapter),
    previous: current && time > 0 ? destination(repeat ? index : Math.max(0, index - 1)) : null,
    next: destination(index + 1),
  };
}

export type StoryPosition = ReturnType<typeof positionAt>;

/** Pixels between a point on the timeline and a section's mark that still mean the section. */
const MARK_REACH = 4;

/**
 * The section a point on the timeline means: the one with the nearest mark, or undefined if no mark
 * is close. `x` counts from the start of the timeline, in pixels like its `width`.
 */
export function sectionNear(
  sections: readonly Section[],
  { x, width, duration }: { x: number; width: number; duration: number },
) {
  let nearest: Section | undefined;
  let reach = MARK_REACH;
  for (const section of sections) {
    const distance = Math.abs((section.start / duration) * width - x);
    // The first section starts at the edge of the timeline, without a mark.
    if (section.start > 0 && distance <= reach) {
      nearest = section;
      reach = distance;
    }
  }
  return nearest;
}
