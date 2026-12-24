import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup } from "@/components/ui/radio-group";
import { t } from "@/i18n";
import { Radio } from "@base-ui/react/radio";
import { LockIcon, SlidersHorizontalIcon } from "lucide-react";
import { type RefObject, useId } from "react";
import { type PlaybackSpeed, playbackSpeeds, speedLabel } from "@/playback-speed";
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
  const speedLabelId = useId();
  const locked = !onSpeedChange;
  return (
    <Popover onOpenChange={onOpenChange}>
      <PopoverTrigger
        aria-label={t(locked ? "player.moreWithLockedSpeed" : "player.moreWithSpeed", {
          speed: speedLabel(speed),
        })}
        render={<PlayerKey icon={<SlidersHorizontalIcon />} label={t("player.more")} />}
      />
      <PopoverContent
        container={container}
        aria-label={t("player.settings")}
        className="w-63 px-3.5 pt-3 pb-3.5 type-control"
      >
        <span aria-hidden="true">{t("player.volume")}</span>
        <VolumeSlider className="mb-1.5" />
        <span id={speedLabelId} className="flex items-center gap-1.5">
          {t("player.speed")}
          {locked && (
            <>
              <LockIcon aria-hidden="true" className="size-4.5 text-primary" />
              <span className="sr-only">{t("player.locked")}</span>
            </>
          )}
        </span>
        <RadioGroup
          aria-labelledby={speedLabelId}
          value={speed}
          disabled={locked}
          onValueChange={(value) => onSpeedChange?.(value)}
          className="mt-1.5 flex rounded-lg border-2 border-primary p-0.5"
        >
          {playbackSpeeds.map(({ value, label }) => (
            <Radio.Root
              key={value}
              value={value}
              className="flex h-12 flex-auto cursor-pointer items-center justify-center rounded-md px-2 data-checked:bg-primary data-checked:text-primary-foreground data-disabled:cursor-not-allowed data-disabled:not-data-checked:text-disabled-foreground"
            >
              {label}
            </Radio.Root>
          ))}
        </RadioGroup>
      </PopoverContent>
    </Popover>
  );
}
