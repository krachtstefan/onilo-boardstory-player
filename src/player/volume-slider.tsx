import { t } from "@/i18n";
import {
  VolumeSlider as MediaVolumeSlider,
  Slider,
  type SliderInstance,
  useMediaRemote,
} from "@vidstack/react";
import { cn } from "cn";
import { useContext } from "react";
import { homeAndEnd } from "./slider-keys";
import { useValueText } from "./use-value-text";
import { type VoiceSound, VoiceSoundContext } from "./voice-sound";

type Look = { compact?: boolean; className?: string };

/** The volume of the video, or of the recorded voice while one plays alongside it. */
export function VolumeSlider(look: Look) {
  const voice = useContext(VoiceSoundContext);
  return voice ? <VoiceVolume voice={voice} {...look} /> : <StoryVolume {...look} />;
}

const root = ({ compact, className }: Look) =>
  cn(
    "relative cursor-pointer touch-none",
    compact ? "h-6 rounded-sm" : "h-12 rounded-xl",
    className,
  );

function StoryVolume(look: Look) {
  const remote = useMediaRemote();
  return (
    <MediaVolumeSlider.Root
      aria-label={t("player.volume")}
      // While muted, the slider shows zero. Vidstack ignores a move back to the volume it still has.
      onValueChange={(value, { trigger }) => {
        if (trigger && value > 0) remote.unmute();
      }}
      onKeyDown={homeAndEnd(
        () => remote.changeVolume(0),
        () => {
          remote.changeVolume(1);
          remote.unmute();
        },
      )}
      className={root(look)}
    >
      <Track {...look} />
    </MediaVolumeSlider.Root>
  );
}

function VoiceVolume({ voice, ...look }: Look & { voice: VoiceSound }) {
  const percent = voice.muted ? 0 : Math.round(voice.volume * 100);
  const slider = useValueText<SliderInstance>(`${percent}%`);
  const change = (value: number) => voice.change({ volume: value / 100, muted: false });
  return (
    <Slider.Root
      ref={slider}
      // As on Vidstack's own. The player's shortcuts leave the arrows to it.
      data-media-volume-slider=""
      aria-label={t("player.volume")}
      min={0}
      max={100}
      step={1}
      keyStep={5}
      shiftKeyMultiplier={2}
      value={percent}
      onValueChange={change}
      onKeyDown={homeAndEnd(
        () => change(0),
        () => change(100),
      )}
      className={root(look)}
    >
      <Track {...look} />
    </Slider.Root>
  );
}

function Track({ compact }: Look) {
  return (
    <>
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
    </>
  );
}
