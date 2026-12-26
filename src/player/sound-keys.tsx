import { t } from "@/i18n";
import { ExpandIcon, ShrinkIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { MutedIcon } from "./icons";
import { PlaybackSettings } from "./playback-settings";
import { PlayerKey, PlayerKeys } from "./player-key";
import { usePlayerToggles } from "./use-player-toggles";

/** Mute, settings and fullscreen. These three stay available and in place in every state. */
export function SoundKeys({
  soundHint,
  ...settings
}: ComponentProps<typeof PlaybackSettings> & {
  /** Points at "Ton aus". */
  soundHint?: ReactNode;
}) {
  const { silent, toggleSound, fullscreen, toggleFullscreen } = usePlayerToggles();
  return (
    <PlayerKeys>
      <div className="relative">
        {soundHint}
        <PlayerKey
          icon={<MutedIcon />}
          label={t("player.mute")}
          aria-pressed={silent}
          onClick={toggleSound}
        />
      </div>
      <PlaybackSettings {...settings} />
      <PlayerKey
        icon={fullscreen ? <ShrinkIcon /> : <ExpandIcon />}
        label={t("player.fullscreen")}
        aria-pressed={fullscreen}
        onClick={toggleFullscreen}
      />
    </PlayerKeys>
  );
}
