import { useMediaUrl } from "@/use-media-url";
import type { Passage } from "@/passage";
import { useMediaPlayer, useMediaState } from "@vidstack/react";
import { useEffect, useRef, useState } from "react";
import type { Take } from "./attempt";
import { videoOf } from "./exact-time";
import { playAlong, setSound } from "./voice";

/** Plays the voice of a take alongside the video. Each take starts with its sound on. */
export function useVoice(take: Take | null, initialVolume: number) {
  const voice = useVoiceElement(take?.audio)?.element;
  return {
    sound: useVoiceSound(voice, take?.id, initialVolume),
    ...usePlayAlong(voice, take?.passage),
  };
}

type Voice = {
  url: string;
  element: HTMLAudioElement;
  status: "loading" | "ready" | "failed";
};

/** Loads a recorded voice. Every audio gets an element and a URL of its own, and both end with it. */
export function useVoiceElement(audio: Blob | undefined) {
  const url = useMediaUrl(audio);
  const [voice, setVoice] = useState<Voice>();
  useEffect(() => {
    if (!url) return undefined;
    const element = new Audio(url);
    element.preload = "auto";
    const listeners = new AbortController();
    const { signal } = listeners;
    const report = (status: Voice["status"]) => setVoice({ url, element, status });
    element.addEventListener("loadedmetadata", () => report("ready"), { signal });
    element.addEventListener("error", () => report("failed"), { signal });
    // Only an effect can pair creating the element with stopping it.
    // oxlint-disable-next-line react/set-state-in-effect
    report("loading");
    return () => {
      listeners.abort();
      element.pause();
      setVoice(undefined);
    };
  }, [url]);
  return voice?.url === url ? voice : undefined;
}

/** Plays a voice alongside the video of the player around it. Does nothing without a passage. */
export function usePlayAlong(voice: HTMLAudioElement | undefined, passage: Passage | undefined) {
  const player = useMediaPlayer();
  const canPlay = useMediaState("canPlay");
  const unlocked = useRef<HTMLAudioElement>(null);
  // Compare the numbers, not the object: an equal passage loaded again must not restart the voice.
  const { start, end, speed } = passage ?? {};
  useEffect(() => {
    const video = canPlay && player ? videoOf(player) : null;
    if (!voice || !video) return undefined;
    if (start === undefined || end === undefined || speed === undefined) return undefined;
    return playAlong(video, voice, { start, end, speed });
  }, [canPlay, player, voice, start, end, speed]);
  return {
    /** Safari only plays a sound later if it has been started during a click once. */
    unlock: () => {
      if (!voice || unlocked.current === voice) return;
      unlocked.current = voice;
      voice.play().catch(() => {});
      voice.pause();
    },
  };
}

/** Volume and mute of a voice. Each recording, told apart by `id`, starts with its sound on. */
export function useVoiceSound(
  voice: HTMLAudioElement | undefined,
  id: string | undefined,
  initialVolume: number,
) {
  const [changed, setChanged] = useState<{ id: string; volume: number; muted: boolean }>();
  // Someone who listened without sound still wants to hear the voice.
  const { volume, muted } =
    changed && changed.id === id ? changed : { volume: initialVolume || 1, muted: false };
  useEffect(() => {
    if (voice) setSound(voice, { volume, muted });
  });
  return {
    volume,
    muted,
    change: (sound: { volume: number; muted: boolean }) => {
      if (id) setChanged({ id, ...sound });
    },
  };
}
