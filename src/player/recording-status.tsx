import { formatTime, spokenTime } from "@/format-time";
import { t } from "@/i18n";
import { MicOffIcon } from "lucide-react";
import { FilledMicIcon } from "./icons";

/** Shows that the microphone is live. `levels` run from 0 to 1, oldest first. */
export function RecordingStatus({
  levels,
  elapsed,
  silent = false,
}: {
  levels: readonly number[];
  elapsed: number;
  /** The microphone is on but doesn't send anything. */
  silent?: boolean;
}) {
  return (
    // As wide as the three keys it replaces, also in a narrow console.
    <div className="flex w-66 flex-col items-center gap-1.5 type-control @max-[745px]/console:w-52 @max-[745px]/console:text-base">
      <div className="-mb-1 flex h-14 w-full items-center justify-between gap-2 rounded-lg border-2 bg-card px-3">
        {/* Without room for every bar, the oldest are cut off. */}
        <span
          aria-hidden="true"
          className="flex h-9 min-w-0 items-center justify-end gap-0.75 overflow-hidden *:shrink-0"
        >
          {levels.map((level, index) => (
            <span
              // The bars are positions on a display; their values move through them.
              // oxlint-disable-next-line react/no-array-index-key
              key={index}
              className="w-1 rounded-xs bg-primary"
              style={{ height: 4 + (silent ? 0 : level * 24) }}
            />
          ))}
          <span className="ml-0.5 h-9 w-1 rounded-xs bg-record" />
        </span>
        <time
          role="timer"
          aria-label={t("player.recordingTime", { time: spokenTime(elapsed) })}
          className="type-timer"
        >
          {formatTime(elapsed)}
        </time>
      </div>
      <span className="flex items-center gap-1.5">
        {silent ? (
          <>
            <MicOffIcon aria-hidden="true" className="size-5 text-primary" />
            {t("player.notHearing")}
          </>
        ) : (
          <>
            <FilledMicIcon aria-hidden="true" className="size-5 text-record" />
            {t("player.recording")}
          </>
        )}
      </span>
    </div>
  );
}
