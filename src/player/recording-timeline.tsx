import { spokenTime } from "@/format-time";
import { t } from "@/i18n";
import { Slider, type SliderInstance } from "@vidstack/react";
import { cn } from "cn";
import { homeAndEnd } from "./slider-keys";
import { TimelineGrip, TimelineRow } from "./timeline";
import { useValueText } from "./use-value-text";

/** Seekable timeline of a voice recording. `levels` run from 0 to 1 across the whole recording. */
export function RecordingTimeline({
  levels,
  elapsed,
  duration,
  onSeek,
  label,
  compact = false,
  disabled = false,
}: {
  levels: readonly number[];
  elapsed: number;
  duration: number;
  onSeek: (seconds: number) => void;
  label: string;
  compact?: boolean;
  disabled?: boolean;
}) {
  const slider = useValueText<SliderInstance>(
    t("time.elapsedOfTotal", { elapsed: spokenTime(elapsed), total: spokenTime(duration) }),
  );
  const played = duration > 0 ? elapsed / duration : 0;
  return (
    <TimelineRow current={elapsed} total={duration} compact={compact}>
      <Slider.Root
        ref={slider}
        aria-label={label}
        disabled={disabled}
        min={0}
        max={duration}
        step={0.1}
        keyStep={5}
        value={elapsed}
        onValueChange={onSeek}
        onKeyDown={
          disabled
            ? undefined
            : homeAndEnd(
                () => onSeek(0),
                () => onSeek(duration),
              )
        }
        className={cn("relative cursor-pointer touch-none rounded-lg", compact ? "h-10" : "h-12")}
      >
        <span
          className={cn(
            "absolute inset-x-0 top-1/2 flex h-8 -translate-y-1/2 items-center justify-between border-primary bg-card",
            compact ? "rounded-md border px-3" : "rounded-lg border-2 px-3.5",
          )}
        >
          {levels.map((level, index) => (
            <span
              // The levels never reorder, and equal values repeat.
              // oxlint-disable-next-line react/no-array-index-key
              key={index}
              className={cn(
                "rounded-xs",
                compact ? "w-0.75" : "w-1",
                compact && index / levels.length > played ? "bg-wave-idle" : "bg-primary",
              )}
              style={{ height: Math.max(4, level * 22) }}
            />
          ))}
        </span>
        <TimelineGrip compact={compact} />
      </Slider.Root>
    </TimelineRow>
  );
}
