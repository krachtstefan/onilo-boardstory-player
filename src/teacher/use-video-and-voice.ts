import { type Passage, elapsedAt } from "@/passage";
import { exactTime } from "@/player/exact-time";
import { passageControls, usePassageBounds } from "@/player/use-passage-playback";
import { usePlayAlong } from "@/player/use-voice";
import { useMediaPlayer, useMediaRemote, useMediaState } from "@vidstack/react";

/** Plays a recording, with or without its video. Counts in seconds of the recording. */
export type Transport = {
  paused: boolean;
  elapsed: number;
  seek: (seconds: number) => void;
  step: (seconds: number) => void;
  toggle: () => void;
  stop: () => void;
};

/** Plays the video of the player around it from the start to the end of a passage, and a voice along with it. */
export function useVideoAndVoice(voice: HTMLAudioElement | undefined, passage: Passage): Transport {
  const player = useMediaPlayer();
  const remote = useMediaRemote();
  const currentTime = useMediaState("currentTime");
  const paused = useMediaState("paused");
  usePassageBounds(passage);
  const { unlock } = usePlayAlong(voice, passage);
  const video = passageControls(passage, { player, currentTime, paused, remote });
  return {
    paused,
    elapsed: video.elapsed,
    seek: video.seek,
    // The next press can arrive before Vidstack reports the previous seek.
    step: (seconds) => {
      if (player) video.seek(elapsedAt(passage, exactTime(player)) + seconds);
    },
    toggle: () => {
      unlock();
      video.toggle();
    },
    stop: () => {
      void player?.pause();
      voice?.pause();
    },
  };
}
