import { formatTime, spokenTime } from "@/format-time";
import { t } from "@/i18n";
import { FilledMicIcon } from "./icons";

/** Shows that the microphone is live. `levels` run from 0 to 1, oldest first. */
export function RecordingStatus({
  levels,
  elapsed,
}: {
  levels: readonly number[];
  elapsed: number;
}) {
  return (
    // As wide as the three keys it replaces.
    <div className="flex w-66 flex-col items-center gap-1.5 type-control">
      <div className="-mb-1 flex h-14 w-full items-center justify-between rounded-lg border-2 bg-card px-3">
        <span aria-hidden="true" className="flex h-9 items-center gap-0.75">
          {levels.map((level, index) => (
            <span
              // The bars are positions on a display; their values move through them.
              // oxlint-disable-next-line react/no-array-index-key
              key={index}
              className="w-1 rounded-xs bg-primary"
              style={{ height: 4 + level * 24 }}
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
        <FilledMicIcon aria-hidden="true" className="size-5 text-record" />
        {t("player.recording")}
      </span>
    </div>
  );
}
