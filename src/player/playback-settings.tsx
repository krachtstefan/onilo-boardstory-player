import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LockIcon, SlidersHorizontalIcon } from "lucide-react";
import type { RefObject } from "react";
import { type PlaybackSpeed, playbackSpeeds, speedLabel } from "./playback-speed";
import { PlayerKey } from "./player-key";
import { VolumeSlider } from "./volume-slider";

/** Volume and playback speed behind "Mehr". Without `onSpeedChange` the speed is locked. */
export function PlaybackSettings({
  speed,
  onSpeedChange,
  onOpenChange,
  container,
}: {
  speed: PlaybackSpeed;
  onSpeedChange?: ((speed: PlaybackSpeed) => void) | undefined;
  onOpenChange: (open: boolean) => void;
  /** An element inside the player. A popover on the body would be invisible in fullscreen. */
  container: RefObject<HTMLElement | null>;
}) {
  const locked = !onSpeedChange;
  return (
    <Popover onOpenChange={onOpenChange}>
      <PopoverTrigger
        aria-label={`Mehr: Lautstärke und Wiedergabetempo, ${speedLabel(speed)}${locked ? ", gesperrt" : ""}`}
        render={<PlayerKey icon={<SlidersHorizontalIcon />} label="Mehr" />}
      />
      <PopoverContent
        container={container}
        aria-label="Lautstärke und Wiedergabetempo"
        className="w-63 px-3.5 pt-3 pb-3.5 type-control"
      >
        <span aria-hidden="true">Lautstärke</span>
        <VolumeSlider className="mb-1.5" />
        {/* Separate buttons, not radios: children shouldn't have to know about the arrow keys. */}
        <fieldset disabled={locked}>
          <legend className="flex items-center gap-1.5">
            Wiedergabetempo
            {locked && (
              <>
                <LockIcon aria-hidden="true" className="size-4.5 text-primary" />
                <span className="sr-only">gesperrt</span>
              </>
            )}
          </legend>
          <div className="mt-1.5 flex rounded-lg border-2 border-primary p-0.5">
            {playbackSpeeds.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={value === speed}
                onClick={() => onSpeedChange?.(value)}
                className="h-12 flex-auto rounded-md px-2 not-aria-pressed:enabled:hover:bg-accent-strong not-aria-pressed:disabled:text-disabled-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:cursor-not-allowed"
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
      </PopoverContent>
    </Popover>
  );
}
