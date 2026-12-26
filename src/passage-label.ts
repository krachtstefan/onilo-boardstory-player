import { formatTime } from "./format-time";
import { t } from "./i18n";
import type { Passage } from "./passage";
import type { Section } from "./sections";

/** Seconds a start or an end may be off a cue point and still count as on it. */
const TOLERANCE = 0.5;
/** Floating point can make half a second a hair longer. */
const ROUNDING = 1e-6;

/** The nearest of these times, or undefined if none is close enough. */
function nearest(times: readonly number[], time: number) {
  let found: number | undefined;
  let reach = TOLERANCE + ROUNDING;
  for (const candidate of times) {
    const distance = Math.abs(candidate - time);
    if (distance > reach) continue;
    found = candidate;
    reach = distance;
  }
  return found;
}

/** What teachers read for a submitted passage. Stored as it is, so later edits don't change it. */
export function passageLabel(
  passage: Pick<Passage, "start" | "end">,
  { sections, duration }: { sections: readonly Section[]; duration: number },
) {
  const boundaries = [...new Set([0, ...sections.map(({ start }) => start), duration])];
  const start = nearest(boundaries, passage.start);
  const end = nearest(boundaries, passage.end);
  if (start === 0 && end === duration) return t("passage.wholeStory");
  if (start !== undefined && end !== undefined) {
    const first = sections.findIndex((section) => section.start === start);
    const next = sections.findIndex((section) => section.start === end);
    const last = (end === duration ? sections.length : next) - 1;
    if (first >= 0 && last > first) {
      return t("passage.sections", { from: first + 1, to: last + 1 });
    }
    if (first >= 0 && last === first) {
      const title = sections[first]?.title;
      const number = first + 1;
      return title ? t("passage.titledSection", { number, title }) : t("story.section", { number });
    }
  }
  return t("passage.times", { from: formatTime(passage.start), to: formatTime(passage.end) });
}
