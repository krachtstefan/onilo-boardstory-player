import { t } from "@/i18n";
import { VolumeSlider as MediaVolumeSlider, useMediaRemote } from "@vidstack/react";
import { cn } from "cn";
import { homeAndEnd } from "./slider-keys";

export function VolumeSlider({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const remote = useMediaRemote();
  return (
    <MediaVolumeSlider.Root
      aria-label={t("player.volume")}
      onKeyDown={homeAndEnd(
        () => remote.changeVolume(0),
        () => remote.changeVolume(1),
      )}
      className={cn(
        "relative cursor-pointer touch-none",
        compact ? "h-6 rounded-sm" : "h-12 rounded-xl",
        className,
      )}
    >
      <span
        className={cn(
          "absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden rounded-full",
          compact ? "h-1 bg-wave-idle" : "h-3.5 border-2 border-primary bg-card",
        )}
      >
        <span className="absolute inset-y-0 left-0 w-(--slider-fill) bg-primary" />
      </span>
      <span
        className={cn(
          "absolute top-1/2 -translate-1/2 rounded-full border-primary bg-card",
          // The thumb stops at the ends of the track instead of hanging over them.
          compact
            ? "left-[clamp(8px,var(--slider-fill),calc(100%-8px))] size-4 border-3"
            : "left-[clamp(16px,var(--slider-fill),calc(100%-16px))] size-8 border-4",
        )}
      />
    </MediaVolumeSlider.Root>
  );
}
