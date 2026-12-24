import { callout } from "@/components/ui/callout";
import { formatTime, spokenTime } from "@/format-time";
import { t } from "@/i18n";
import { type Section, type StoryPosition, positionAt } from "@/sections";
import {
  TimeSlider,
  type TimeSliderInstance,
  useMediaRemote,
  useSliderStore,
} from "@vidstack/react";
import { cn } from "cn";
import { memo, useEffect, useState } from "react";
import { homeAndEnd } from "./slider-keys";
import { TimelineGrip, TimelineRow } from "./timeline";
import { useValueText } from "./use-value-text";

const percent = (time: number, duration: number) =>
  `${duration > 0 ? (time / duration) * 100 : 0}%`;

/** The position in words, for screen readers. */
function spokenPosition({ sections, time, duration, index, chapter }: StoryPosition) {
  return [
    index >= 0 && t("story.sectionOfTotal", { number: index + 1, total: sections.length }),
    chapter.title,
    t("time.elapsedOfTotal", { elapsed: spokenTime(time), total: spokenTime(duration) }),
  ]
    .filter(Boolean)
    .join(", ");
}

/** The story's timeline without a grip, for a running recording. */
export function StoryProgress({ position }: { position: StoryPosition }) {
  const { time, duration } = position;
  return (
    <TimelineRow current={time} total={duration}>
      <div className="relative h-12">
        <progress
          aria-label={t("player.progress")}
          aria-valuetext={spokenPosition(position)}
          max={duration || 1}
          value={Math.min(time, duration)}
          className="sr-only"
        />
        <Rail position={position} />
      </div>
    </TimelineRow>
  );
}

/** The story's seekable timeline with its sections and chapters. */
export function StoryTimeline({
  position,
  videoUrl,
}: {
  position: StoryPosition;
  videoUrl: string;
}) {
  const { time, duration } = position;
  const remote = useMediaRemote();
  const slider = useValueText<TimeSliderInstance>(spokenPosition(position));
  // The preview streams a second copy of the video, so it only mounts once someone needs it.
  const [preview, setPreview] = useState(false);
  useEffect(() => {
    if (!preview) return undefined;
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreview(false);
    };
    window.addEventListener("keydown", dismissOnEscape);
    return () => window.removeEventListener("keydown", dismissOnEscape);
  }, [preview]);

  return (
    <TimelineRow current={time} total={duration}>
      <TimeSlider.Root
        ref={slider}
        aria-label={t("player.timeline")}
        className="relative h-12 cursor-pointer touch-none rounded-xl aria-disabled:cursor-default"
        onPointerEnter={() => setPreview(true)}
        onFocus={() => setPreview(true)}
        onKeyDown={homeAndEnd(
          () => remote.seek(0),
          () => remote.seek(duration),
        )}
      >
        <InteractiveRail position={position} videoUrl={videoUrl} preview={preview} />
      </TimeSlider.Root>
    </TimelineRow>
  );
}

function Rail({ position, target }: { position: StoryPosition; target?: StoryPosition | null }) {
  const { sections, duration, time: currentTime, chapter } = position;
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
        {target && target.chapter.start !== chapter.start && (
          <Stretch
            className="bg-chapter-preview"
            from={target.chapter.start}
            to={target.chapter.end}
            duration={duration}
          />
        )}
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
function InteractiveRail({
  position,
  videoUrl,
  preview,
}: {
  position: StoryPosition;
  videoUrl: string;
  preview: boolean;
}) {
  const { pointing, dragging, focused, pointerRate, fillRate } = useSliderStore();
  const { duration, sections } = position;
  const time = (pointing || dragging ? pointerRate : fillRate) * duration;
  const target =
    duration && (pointing || dragging || focused) ? positionAt(sections, time, duration) : null;
  return (
    <>
      <Rail position={position} target={target} />
      <TimelineGrip />
      {preview && (
        <SectionPreview videoUrl={videoUrl} target={target} showPointer={pointing && !dragging} />
      )}
    </>
  );
}

/**
 * Where a click would land: picture, section number, time and the chapter it belongs to.
 * Hidden from screen readers because the slider's own value says the same.
 */
function SectionPreview({
  videoUrl,
  target,
  showPointer,
}: {
  videoUrl: string;
  target: StoryPosition | null;
  showPointer: boolean;
}) {
  const title = target?.chapter.title;
  const left = target ? percent(target.time, target.duration) : "0%";
  return (
    <div aria-hidden="true" hidden={!target}>
      {showPointer && (
        <span
          className="absolute top-1/2 size-6 -translate-1/2 rounded-full border-3 border-primary bg-card"
          style={{ left }}
        />
      )}
      <div className="absolute inset-x-0 bottom-14 z-10">
        <div
          className={cn(callout.box, "absolute bottom-0 w-49 -translate-x-1/2 p-1.5 pb-2.5")}
          // Near the ends the card stays above the console while its arrow follows the time.
          style={{ left: `clamp(32px, ${left}, calc(100% - 32px))` }}
        >
          <TimeSlider.Video
            src={videoUrl}
            className="block aspect-video w-full rounded-sm bg-accent-strong object-contain"
          />
          <span className="mx-1 mt-2 flex items-baseline justify-between text-base/5 font-extrabold text-primary">
            {target && target.index >= 0 && t("story.section", { number: target.index + 1 })}
            <b className="ml-auto font-black text-foreground tabular-nums">
              {target && formatTime(target.time)}
            </b>
          </span>
          {title && (
            <span className="mx-1 mt-0.5 block text-lg/5.5 font-extrabold text-balance italic">
              {title}
            </span>
          )}
        </div>
        <span className={cn(callout.arrow, "-translate-x-1/2")} style={{ left }} />
      </div>
    </div>
  );
}
