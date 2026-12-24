import { formatTime } from "@/format-time";
import { cn } from "cn";
import type { ReactNode } from "react";

/** Elapsed time, track and total time on one shared grid, so the track never moves between states. */
export function TimelineRow({
  current,
  total,
  compact = false,
  children,
}: {
  current: number;
  total: number;
  compact?: boolean;
  children: ReactNode;
}) {
  const time = compact ? "text-sm/5 font-extrabold tabular-nums" : "type-time";
  return (
    <div
      className={cn(
        "grid items-center",
        compact ? "grid-cols-[32px_1fr_32px] gap-3" : "grid-cols-[50px_1fr_50px] gap-4",
      )}
    >
      <time className={time}>{formatTime(current)}</time>
      {children}
      <time className={cn(time, "text-right text-muted-foreground")}>{formatTime(total)}</time>
    </div>
  );
}

/** An upright grip rather than a disc, so it can't be mistaken for the record button. */
export function TimelineGrip({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={cn(
        "absolute top-1/2 left-(--slider-fill) -translate-x-1/2 -translate-y-1/2 border-primary bg-card",
        compact
          ? "h-10 w-3.5 rounded-sm border-3"
          : "-mt-px h-10 w-5.5 rounded-md border-4 shadow-[0_3px_0_var(--primary)]",
      )}
    />
  );
}
