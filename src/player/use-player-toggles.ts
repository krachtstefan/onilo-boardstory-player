import { useMediaRemote, useMediaState } from "@vidstack/react";
import { useContext } from "react";
import { VoiceSoundContext } from "./voice-sound";

/** As in Vidstack, for a sound that comes back while its volume is zero. */
const AUDIBLE = 0.25;

/** Sound and fullscreen, which students and teachers switch the same way. */
export function usePlayerToggles() {
  const remote = useMediaRemote();
  const voice = useContext(VoiceSoundContext);
  const video = { muted: useMediaState("muted"), volume: useMediaState("volume") };
  const { muted, volume } = voice ?? video;
  const fullscreen = useMediaState("fullscreen");
  // A volume of zero is just as silent as mute.
  const silent = muted || volume === 0;
  return {
    silent,
    toggleSound: () => {
      if (voice) voice.change({ muted: !silent, volume: volume || AUDIBLE });
      else if (silent) remote.unmute();
      else remote.mute();
    },
    fullscreen,
    toggleFullscreen: () => remote.toggleFullscreen(),
  };
}
