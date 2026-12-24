import { ExpandIcon, ShrinkIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { MutedIcon } from "./icons";
import { PlaybackSettings } from "./playback-settings";
import { PlayerKey, PlayerKeys } from "./player-key";
import { usePlayerToggles } from "./use-player-toggles";

/** Mute, settings and fullscreen. These three stay available and in place in every state. */
export function SoundKeys(settings: ComponentProps<typeof PlaybackSettings>) {
  const { silent, toggleSound, fullscreen, toggleFullscreen } = usePlayerToggles();
  return (
    <PlayerKeys>
      <PlayerKey icon={<MutedIcon />} label="Ton aus" aria-pressed={silent} onClick={toggleSound} />
      <PlaybackSettings {...settings} />
      <PlayerKey
        icon={fullscreen ? <ShrinkIcon /> : <ExpandIcon />}
        label="Vollbild"
        aria-pressed={fullscreen}
        onClick={toggleFullscreen}
      />
    </PlayerKeys>
  );
}
