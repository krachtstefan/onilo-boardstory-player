import { useMediaUrl } from "@/use-media-url";
import { useMediaPlayer, useMediaState } from "@vidstack/react";
import { useEffect, useRef, useState } from "react";
import type { Take } from "./attempt";
import { videoOf } from "./exact-time";
import { playAlong } from "./voice";

/** Plays the voice of a take alongside the video. Each take starts with its sound on. */
export function useVoice(take: Take | null, initialVolume: number) {
  const player = useMediaPlayer();
  const canPlay = useMediaState("canPlay");
  const url = useMediaUrl(take?.audio);
  const passage = take?.passage;
  const voice = useRef<HTMLAudioElement>(null);
  const unlocked = useRef(false);
  useEffect(() => {
    const video = canPlay && player ? videoOf(player) : null;
    if (!url || !video || !passage) return undefined;
    const element = new Audio(url);
    element.preload = "auto";
    voice.current = element;
    const stop = playAlong(video, element, passage);
    return () => {
      stop();
      voice.current = null;
      unlocked.current = false;
    };
  }, [canPlay, player, url, passage]);

  const [changed, setChanged] = useState<{ id: string; volume: number; muted: boolean }>();
  // Someone who listened without sound still wants to hear themselves.
  const { volume, muted } =
    changed && changed.id === take?.id ? changed : { volume: initialVolume || 1, muted: false };

  useEffect(() => {
    if (!voice.current) return;
    voice.current.volume = volume;
    voice.current.muted = muted;
  });

  return {
    sound: {
      volume,
      muted,
      change: (sound: { volume: number; muted: boolean }) =>
        take && setChanged({ id: take.id, ...sound }),
    },
    /** Safari only plays a sound later if it has been started during a click once. */
    unlock() {
      const element = voice.current;
      if (!element || unlocked.current) return;
      unlocked.current = true;
      element.play().catch(() => {});
      element.pause();
    },
  };
}
