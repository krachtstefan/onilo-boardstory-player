import { useEffect, useState } from "react";
import type { Transport } from "./use-video-and-voice";

/** The end of a voice can be a moment before the end of its passage. */
const TOLERANCE = 0.1;
/** Milliseconds between two looks at the clock of a playing voice. */
const LOOK_EVERY = 100;

/**
 * After a jump to the end of a recording, Chrome doesn't call it ended. An unknown length is NaN or
 * Infinity and never reached.
 */
const isAtEnd = (voice: HTMLAudioElement) => voice.ended || voice.currentTime >= voice.duration;

const atStart = { paused: true, elapsed: 0 };

/**
 * Plays a voice without its video. Does nothing without a voice. `duration` is the length of the
 * passage, because a browser may not know the length of a recording.
 */
export function useVoiceAlone(voice: HTMLAudioElement | undefined, duration: number): Transport {
  const [clock, setClock] = useState(atStart);
  useEffect(() => {
    if (!voice) return undefined;
    const look = () => {
      if (!voice.paused && voice.currentTime >= duration) voice.pause();
      setClock({
        paused: voice.paused || voice.ended,
        elapsed: isAtEnd(voice) ? duration : Math.min(voice.currentTime, duration),
      });
    };
    const listeners = new AbortController();
    for (const type of ["play", "pause", "seeking", "seeked", "ended", "durationchange"]) {
      voice.addEventListener(type, look, { signal: listeners.signal });
    }
    const timer = window.setInterval(() => !voice.paused && look(), LOOK_EVERY);
    look();
    return () => {
      listeners.abort();
      window.clearInterval(timer);
    };
  }, [voice, duration]);

  const seek = (seconds: number) => {
    if (voice) moveTo(voice, Math.min(Math.max(seconds, 0), duration));
  };
  return {
    ...clock,
    seek,
    step: (seconds) => voice && seek(voice.currentTime + seconds),
    toggle: () => {
      if (!voice) return;
      if (!voice.paused && !voice.ended) {
        voice.pause();
        return;
      }
      if (isAtEnd(voice) || voice.currentTime >= duration - TOLERANCE) seek(0);
      // If the browser refuses, the button still says “Abspielen”.
      voice.play().catch(() => {});
    },
    stop: () => voice?.pause(),
  };
}

function moveTo(voice: HTMLAudioElement, seconds: number) {
  voice.currentTime = seconds;
}
