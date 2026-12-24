import { useMediaRemote, useMediaState } from "@vidstack/react";

/** Sound and fullscreen, which students and teachers switch the same way. */
export function usePlayerToggles() {
  const remote = useMediaRemote();
  const muted = useMediaState("muted");
  const volume = useMediaState("volume");
  const fullscreen = useMediaState("fullscreen");
  // A volume of zero is just as silent as mute.
  const silent = muted || volume === 0;
  return {
    silent,
    toggleSound: () => (silent ? remote.unmute() : remote.mute()),
    fullscreen,
    toggleFullscreen: () => remote.toggleFullscreen(),
  };
}
