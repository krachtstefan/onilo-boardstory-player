import { formatTime, spokenTime } from "@/format-time";
import { type Section, type Story, chapterAt, sectionIndexAt } from "@/sections";
import {
  TimeSlider,
  type TimeSliderInstance,
  useMediaRemote,
  useMediaState,
  useSliderStore,
} from "@vidstack/react";
import { type ReactNode, memo, useEffect, useState } from "react";
import { homeAndEnd } from "./slider-keys";
import { TimelineGrip, TimelineRow } from "./timeline";
import { useValueText } from "./use-value-text";

const percent = (time: number, duration: number) =>
  `${duration > 0 ? (time / duration) * 100 : 0}%`;

/** The story's timeline with its sections and chapters. `readOnly` shows progress without a grip. */
export function StoryTimeline({ story, readOnly = false }: { story: Story; readOnly?: boolean }) {
  const { sections } = story;
  const remote = useMediaRemote();
  const duration = useMediaState("duration");
  const currentTime = useMediaState("currentTime");
  // The preview streams a second copy of the video, so it only mounts once someone needs it.
  const [preview, setPreview] = useState(false);

  const place = [
    sections.length > 0 &&
      `Abschnitt ${sectionIndexAt(sections, currentTime) + 1} von ${sections.length}`,
    chapterAt(sections, currentTime, duration).title,
    `${spokenTime(currentTime)} von ${spokenTime(duration)}`,
  ]
    .filter(Boolean)
    .join(", ");
  const slider = useValueText<TimeSliderInstance>(place);

  if (readOnly) {
    return (
      <TimelineRow current={currentTime} total={duration}>
        <div className="relative h-12">
          <progress
            aria-label="Fortschritt der Geschichte"
            aria-valuetext={place}
            max={duration || 1}
            value={Math.min(currentTime, duration)}
            className="sr-only"
          />
          <Rail sections={sections} duration={duration} currentTime={currentTime} />
        </div>
      </TimelineRow>
    );
  }

  return (
    <TimelineRow current={currentTime} total={duration}>
      <TimeSlider.Root
        ref={slider}
        aria-label="Zeitleiste"
        className="relative h-12 cursor-pointer touch-none rounded-xl aria-disabled:cursor-default"
        onPointerEnter={() => setPreview(true)}
        onFocus={() => setPreview(true)}
        onKeyDown={homeAndEnd(
          () => remote.seek(0),
          () => remote.seek(duration),
        )}
      >
        <Rail sections={sections} duration={duration} currentTime={currentTime}>
          <PreviewedChapter sections={sections} duration={duration} currentTime={currentTime} />
        </Rail>
        <TimelineGrip />
        {preview && (
          <SectionPreview story={story} duration={duration} onDismiss={() => setPreview(false)} />
        )}
      </TimeSlider.Root>
    </TimelineRow>
  );
}

function Rail({
  sections,
  duration,
  currentTime,
  children,
}: {
  sections: readonly Section[];
  duration: number;
  currentTime: number;
  children?: ReactNode;
}) {
  const chapter = chapterAt(sections, currentTime, duration);
  return (
    <>
      <span className="absolute inset-x-0 top-1/2 h-3.5 -translate-y-1/2 overflow-hidden rounded-full border-2 border-primary bg-card">
        {sections.length > 0 && (
          <Stretch
            className="bg-chapter"
            from={chapter.start}
            to={chapter.end}
            duration={duration}
          />
        )}
        {children}
        {/* The dark edge keeps orange and yellow apart when no grip marks the position. */}
        <Stretch
          className="border-r-2 border-primary bg-progress"
          from={0}
          to={currentTime}
          duration={duration}
        />
      </span>
      <SectionMarks sections={sections} duration={duration} />
    </>
  );
}

function Stretch({
  className,
  from,
  to,
  duration,
}: {
  className: string;
  from: number;
  to: number;
  duration: number;
}) {
  return (
    <span
      className={`absolute inset-y-0 ${className}`}
      style={{ left: percent(from, duration), width: percent(to - from, duration) }}
    />
  );
}

/** Tall notches start a chapter, short ticks start a section inside it. */
const SectionMarks = memo(function SectionMarks({
  sections,
  duration,
}: {
  sections: readonly Section[];
  duration: number;
}) {
  if (!duration) return null;
  return sections
    .filter((section) => section.start > 0)
    .map(({ start, title }) => (
      <span
        key={start}
        className={
          title
            ? "absolute top-1/2 h-5.5 w-1 -translate-1/2 rounded-xs bg-primary ring-2 ring-background"
            : "absolute top-1/2 h-1.5 w-0.5 -translate-1/2 rounded-[1px] bg-primary/70"
        }
        style={{ left: percent(start, duration) }}
      />
    ));
});

/** Story time under the pointer, or at the grip while the slider has keyboard focus. */
function usePreviewTime(duration: number) {
  const { pointing, dragging, focused, pointerRate, fillRate } = useSliderStore();
  if (!duration || !(pointing || dragging || focused)) return null;
  return (pointing || dragging ? pointerRate : fillRate) * duration;
}

/** Tints the chapter a click would lead to. The current chapter keeps its own colour. */
function PreviewedChapter({
  sections,
  duration,
  currentTime,
}: {
  sections: readonly Section[];
  duration: number;
  currentTime: number;
}) {
  const time = usePreviewTime(duration);
  if (time === null || sections.length === 0) return null;
  const { start, end } = chapterAt(sections, time, duration);
  if (start === chapterAt(sections, currentTime, duration).start) return null;
  return <Stretch className="bg-chapter-preview" from={start} to={end} duration={duration} />;
}

/**
 * Where a click would land: picture, section number, time and the chapter it belongs to.
 * Hidden from screen readers because the slider's own value says the same.
 */
function SectionPreview({
  story: { sections, videoUrl },
  duration,
  onDismiss,
}: {
  story: Story;
  duration: number;
  onDismiss: () => void;
}) {
  const time = usePreviewTime(duration);
  const { pointing, dragging } = useSliderStore();

  useEffect(() => {
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", dismissOnEscape);
    return () => window.removeEventListener("keydown", dismissOnEscape);
  }, [onDismiss]);

  const { title } = chapterAt(sections, time ?? 0, duration);
  const left = percent(time ?? 0, duration);
  return (
    <div aria-hidden="true" hidden={time === null}>
      {pointing && !dragging && (
        <span
          className="absolute top-1/2 size-6 -translate-1/2 rounded-full border-3 border-primary bg-card"
          style={{ left }}
        />
      )}
      <div
        className="absolute bottom-14 z-10 w-49 -translate-x-1/2 rounded-lg border-3 border-primary bg-card p-1.5 pb-2.5 shadow-popover"
        // Near the ends the card stays above the console while its arrow follows the time.
        style={{ left: `clamp(32px, ${left}, calc(100% - 32px))` }}
      >
        <TimeSlider.Video
          src={videoUrl}
          className="block aspect-video w-full rounded-sm bg-accent-strong object-contain"
        />
        <span className="mx-1 mt-2 flex items-baseline justify-between text-base/5 font-extrabold text-primary">
          {sections.length > 0 && `Abschnitt ${sectionIndexAt(sections, time ?? 0) + 1}`}
          <b className="ml-auto font-black text-foreground tabular-nums">{formatTime(time ?? 0)}</b>
        </span>
        {title && (
          <span className="mx-1 mt-0.5 block text-lg/5.5 font-extrabold text-balance italic">
            {title}
          </span>
        )}
      </div>
      <span
        className="absolute bottom-[43px] z-10 -translate-x-1/2 border-9 border-b-0 border-transparent border-t-primary"
        style={{ left }}
      />
    </div>
  );
}
