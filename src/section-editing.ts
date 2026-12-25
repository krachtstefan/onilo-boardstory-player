import { toHundredths } from "./format-time";
import type { Section } from "./sections";

/**
 * A section in the editor. Its id survives a new time or title, so an edit made a moment later
 * still finds it and its row keeps the focus.
 */
export type EditableSection = Section & { id: string };

export type Sections = readonly EditableSection[];

/** Seconds between two starts, and between the last start and the end of the video. */
const MIN_LENGTH = 0.5;
/** 10.6 - 10.1 is a little less than 0.5 in floating point. */
const ROUNDING_ERROR = 1e-6;

export const isLongEnough = (seconds: number) => seconds >= MIN_LENGTH - ROUNDING_ERROR;

export const withId = (section: Section): EditableSection => ({
  ...section,
  id: crypto.randomUUID(),
});

/** Why no section can start here, or undefined if one can. */
export function refusalAt(
  sections: readonly Section[],
  start: number,
  duration: number,
): "tooClose" | "tooLate" | undefined {
  // Without sections the beginning still counts, because the first cue point adds a section there.
  if (
    !isLongEnough(start) ||
    sections.some((other) => !isLongEnough(Math.abs(other.start - start)))
  ) {
    return "tooClose";
  }
  return isLongEnough(duration - start) ? undefined : "tooLate";
}

// Every edit below returns the same array when it changes nothing, so callers can tell.

export function addSection(sections: Sections, start: number, duration: number): Sections {
  if (refusalAt(sections, start, duration)) return sections;
  const all = sections.length > 0 ? sections : [withId({ start: 0 })];
  return [...all, withId({ start })].toSorted((a, b) => a.start - b.start);
}

/**
 * The times a field accepts for a section, both ends included. They round inwards to what the
 * field can show, so nothing inside the range breaks a rule. The time on screen always counts.
 */
export function timeRange(sections: Sections, index: number, duration: number) {
  if (index === 0) return { from: 0, to: 0 };
  const section = sections[index];
  const previous = sections[index - 1];
  if (!section || !previous) throw new RangeError("Only a movable section has a time range");
  const current = toHundredths(section.start);
  const earliest = previous.start + MIN_LENGTH;
  const latest = (sections[index + 1]?.start ?? duration) - MIN_LENGTH;
  return {
    from: Math.min(current, Math.ceil((earliest - ROUNDING_ERROR) * 100)) / 100,
    to: Math.max(current, Math.floor((latest + ROUNDING_ERROR) * 100)) / 100,
  };
}

export function moveSection(
  sections: Sections,
  id: string,
  start: number,
  duration: number,
): Sections {
  const index = sections.findIndex((section) => section.id === id);
  const section = sections[index];
  if (!section || index === 0) return sections;
  const { from, to } = timeRange(sections, index, duration);
  if (start < from || start > to || toHundredths(start) === toHundredths(section.start)) {
    return sections;
  }
  return sections.with(index, { ...section, start });
}

/** An empty title removes it, so the section belongs to the chapter before. */
export function renameSection(sections: Sections, id: string, title: string): Sections {
  const index = sections.findIndex((section) => section.id === id);
  const section = sections[index];
  const next = title.trim();
  if (!section || next === (section.title ?? "")) return sections;
  const { start } = section;
  return sections.with(index, { id, start, ...(next && { title: next }) });
}

/** A single section is the same as none, so removing the last cue point also drops the first title. */
export function removeSection(sections: Sections, id: string): Sections {
  const index = sections.findIndex((section) => section.id === id);
  if (index < 1) return sections;
  return sections.length === 2 ? [] : sections.toSpliced(index, 1);
}
