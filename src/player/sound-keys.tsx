import { useMediaRemote, useMediaState } from "@vidstack/react";
import { ExpandIcon, ShrinkIcon, VolumeXIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { PlaybackSettings } from "./playback-settings";
import { PlayerKey, PlayerKeys } from "./player-key";

/** Mute, settings and fullscreen. These three stay available and in place in every state. */
export function SoundKeys(settings: ComponentProps<typeof PlaybackSettings>) {
  const remote = useMediaRemote();
  const muted = useMediaState("muted");
  const volume = useMediaState("volume");
  const fullscreen = useMediaState("fullscreen");
  const silent = muted || volume === 0;
  return (
    <PlayerKeys>
      <PlayerKey
        icon={<VolumeXIcon className="[&>path:first-child]:fill-current" />}
        label="Ton aus"
        aria-pressed={silent}
        onClick={() => (silent ? remote.unmute() : remote.mute())}
      />
      <PlaybackSettings {...settings} />
      <PlayerKey
        icon={fullscreen ? <ShrinkIcon /> : <ExpandIcon />}
        label="Vollbild"
        aria-pressed={fullscreen}
        onClick={() => remote.toggleFullscreen()}
      />
    </PlayerKeys>
  );
}
