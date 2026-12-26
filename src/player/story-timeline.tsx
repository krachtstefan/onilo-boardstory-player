import { callout } from "@/components/ui/callout";
import { formatPreciseTime, formatTime, spokenTime } from "@/format-time";
import { t } from "@/i18n";
import { type Section, type StoryPosition, positionAt, sectionNear } from "@/sections";
import {
  TimeSlider,
  type TimeSliderInstance,
  useMediaPlayer,
  useMediaRemote,
  useSliderStore,
} from "@vidstack/react";
import { cn } from "cn";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  memo,
  useEffect,
  useRef,
  useState,
} from "react";
import { exactTime } from "./exact-time";
import { homeAndEnd } from "./slider-keys";
import { TimelineGrip, TimelineRow } from "./timeline";
import { useValueText } from "./use-value-text";

/** Vidstack's time slider also counts from 0 to 100. */
const share = (time: number, duration: number) => (duration > 0 ? (time / duration) * 100 : 0);
const percent = (time: number, duration: number) => `${share(time, duration)}%`;

/** Pixels a mouse may move while its button is down before a click becomes a drag. */
const CLICK_TOLERANCE = 3;

type Preview = "hidden" | "pointer" | { keyboardIndex: number };

/**
 * For what the timeline shows under the pointer. It changes on a press, before the event reaches
 * React, and React ignores an event whose target is gone.
 */
const decoration = "pointer-events-none absolute top-1/2 -translate-1/2";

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

/**
 * The story's seekable timeline with its sections and chapters. A click on or right beside a mark
 * goes to the exact start of that section. Elsewhere, and after a drag, it goes to the pointer.
 */
export function StoryTimeline({
  position,
  videoUrl,
  compact = false,
  precise = false,
  disabled = false,
}: {
  position: StoryPosition;
  videoUrl: string | undefined;
  compact?: boolean;
  /** Shows the position with hundredths of a second. */
  precise?: boolean;
  disabled?: boolean;
}) {
  const { time, duration, sections } = position;
  const player = useMediaPlayer();
  const remote = useMediaRemote();
  const slider = useValueText<TimeSliderInstance>(spokenPosition(position));
  /** Where the button went down, as long as it can still become a click. */
  const pressedAt = useRef<number>(undefined);
  // The preview streams a second copy of the video, so it only mounts once someone needs it.
  const [preview, setPreview] = useState<Preview>("hidden");
  const keyboardIndex = typeof preview === "object" ? preview.keyboardIndex : undefined;
  const selected = keyboardIndex === undefined ? undefined : sections[keyboardIndex];
  const previewKey = useRef<string | null>(null);
  useEffect(() => {
    if (preview === "hidden") return undefined;
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreview("hidden");
    };
    window.addEventListener("keydown", dismissOnEscape);
    return () => window.removeEventListener("keydown", dismissOnEscape);
  }, [preview]);

  function pointAt(section: Section) {
    slider.current?.$state.pointerValue.set(share(section.start, duration));
  }

  // Capture before Vidstack: it seeks on keyup, even if Shift was released first.
  function previewSection(event: ReactKeyboardEvent) {
    if (disabled || compact || !duration || !sections.length) return;
    const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (event.shiftKey && direction) {
      previewKey.current = event.key;
      // A quick preview after a jump can beat Vidstack's position update.
      const from =
        keyboardIndex ??
        (player ? positionAt(sections, exactTime(player), duration).index : position.index);
      const index = Math.max(0, Math.min(sections.length - 1, from + direction));
      const section = sections[index];
      if (section) {
        setPreview({ keyboardIndex: index });
        pointAt(section);
      }
    } else if (selected && event.key === "Enter") {
      remote.seek(selected.start);
      setPreview("hidden");
    } else {
      // Leave the whole reading screen visible after a jump.
      if (direction) setPreview("hidden");
      else if (event.key === "Home" || event.key === "End") setPreview("pointer");
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  function sectionAt({ clientX }: { clientX: number }) {
    const box = slider.current?.el?.getBoundingClientRect();
    return box && sectionNear(sections, { x: clientX - box.left, width: box.width, duration });
  }

  const isClick = ({ clientX }: { clientX: number }) =>
    pressedAt.current !== undefined && Math.abs(clientX - pressedAt.current) <= CLICK_TOLERANCE;

  /** Puts the slider's pointer on a mark close to it. The preview shows whatever is there. */
  function snapPointer(event: ReactPointerEvent) {
    if (selected) setPreview("pointer");
    if (event.buttons > 0 && !isClick(event)) {
      pressedAt.current = undefined;
      return;
    }
    const section = sectionAt(event);
    if (section) pointAt(section);
  }

  return (
    <>
      {!compact && (
        <output className="sr-only">
          {selected &&
            t("player.preview", {
              position: spokenPosition(positionAt(sections, selected.start, duration)),
            })}
        </output>
      )}
      <TimelineRow current={time} total={duration} compact={compact} precise={precise}>
        <TimeSlider.Root
          ref={slider}
          disabled={disabled}
          aria-label={t("player.timeline")}
          className={cn(
            "relative cursor-pointer touch-none rounded-xl aria-disabled:cursor-default",
            compact ? "h-10" : "h-12",
          )}
          onPointerEnter={() => setPreview("pointer")}
          onPointerDown={(event) => {
            pressedAt.current = event.clientX;
            snapPointer(event);
          }}
          onPointerMove={snapPointer}
          onMediaSeekRequest={(_, request) => {
            const release = request.triggers.findType("pointerup");
            const section =
              release instanceof PointerEvent && isClick(release) ? sectionAt(release) : undefined;
            pressedAt.current = undefined;
            if (!section) return;
            request.preventDefault();
            remote.seek(section.start);
          }}
          onFocus={() => setPreview("pointer")}
          onBlur={() => {
            previewKey.current = null;
            setPreview("hidden");
          }}
          onKeyDownCapture={previewSection}
          onKeyUpCapture={(event) => {
            if (event.key !== previewKey.current) return;
            previewKey.current = null;
            event.preventDefault();
            event.stopPropagation();
          }}
          onKeyDown={homeAndEnd(
            () => remote.seek(0),
            () => remote.seek(duration),
          )}
        >
          <InteractiveRail
            position={position}
            videoUrl={videoUrl}
            preview={preview !== "hidden"}
            selected={selected}
            compact={compact}
          />
        </TimeSlider.Root>
      </TimelineRow>
    </>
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
        data-slot="section-mark"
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
  selected,
  compact,
}: {
  position: StoryPosition;
  videoUrl: string | undefined;
  preview: boolean;
  selected: Section | undefined;
  compact: boolean;
}) {
  const { pointing, dragging, focused, pointerValue, pointerRate, fillRate } = useSliderStore();
  const { duration, sections } = position;
  // `snapPointer` has put the pointer exactly there.
  const snapped =
    selected ??
    (pointing
      ? sections.find(({ start }) => start > 0 && share(start, duration) === pointerValue)
      : undefined);
  const time = (pointing || dragging ? pointerRate : fillRate) * duration;
  const target =
    duration && (selected || pointing || dragging || focused)
      ? positionAt(sections, snapped?.start ?? time, duration)
      : null;
  return (
    <>
      <Rail position={position} target={target} />
      <TimelineGrip compact={compact} />
      {snapped && (
        // Bigger than any other mark, so it doesn't depend on color.
        <span
          className={cn(decoration, "h-8 w-2 rounded-sm bg-primary ring-2 ring-background")}
          style={{ left: percent(snapped.start, duration) }}
        />
      )}
      {preview && (
        <SectionPreview
          videoUrl={videoUrl}
          target={target}
          isExact={Boolean(snapped)}
          showPointer={pointing && !dragging && !snapped}
        />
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
  isExact,
  showPointer,
}: {
  videoUrl: string | undefined;
  target: StoryPosition | null;
  /** Whether a click would land on the start of a section, which can be between two seconds. */
  isExact: boolean;
  showPointer: boolean;
}) {
  const title = target?.chapter.title;
  const left = target ? percent(target.time, target.duration) : "0%";
  return (
    <div aria-hidden="true" hidden={!target}>
      {showPointer && (
        <span
          className={cn(decoration, "size-6 rounded-full border-3 border-primary bg-card")}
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
            className="block aspect-video w-full rounded-sm bg-accent-strong object-contain data-error:hidden [@media(max-height:500px)]:max-h-16"
          />
          <span className="mx-1 mt-2 flex items-baseline justify-between text-base/5 font-extrabold text-primary">
            {target && target.index >= 0 && t("story.section", { number: target.index + 1 })}
            <b className="ml-auto font-black text-foreground tabular-nums">
              {target && (isExact ? formatPreciseTime : formatTime)(target.time)}
            </b>
          </span>
          {title && (
            <span className="mx-1 mt-0.5 line-clamp-3 text-lg/5.5 font-extrabold text-balance wrap-anywhere italic [@media(max-height:500px)]:line-clamp-1">
              {title}
            </span>
          )}
        </div>
        <span className={cn(callout.arrow, "-translate-x-1/2")} style={{ left }} />
      </div>
    </div>
  );
}
