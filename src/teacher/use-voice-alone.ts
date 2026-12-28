import { useEffect, useState } from "react";
import type { Transport } from "./use-video-and-voice";

/** The end of a voice can be a moment before the end of its passage. */
const TOLERANCE = 0.1;
/** Milliseconds between two looks at the clock of a playing voice. */
const LOOK_EVERY = 100;

/**
 * Whether the voice is over. It can be shorter than its passage, and after a jump to the end of a
 * recording Chrome doesn't call it ended. An unknown length is NaN or Infinity and never reached.
 */
const isAtEnd = (voice: HTMLAudioElement, duration: number) =>
  voice.ended || voice.currentTime >= duration || voice.currentTime >= voice.duration;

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
      const atEnd = isAtEnd(voice, duration);
      setClock({
        paused: voice.paused || atEnd,
        elapsed: atEnd ? duration : voice.currentTime,
      });
    };
    const listeners = new AbortController();
    for (const type of ["play", "pause", "seeking", "seeked", "ended"]) {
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
      const atEnd = isAtEnd(voice, duration);
      if (!voice.paused && !atEnd) {
        voice.pause();
        return;
      }
      if (atEnd || voice.currentTime >= duration - TOLERANCE) seek(0);
      // If the browser refuses, the button still says “Abspielen”.
      voice.play().catch(() => {});
    },
    stop: () => voice?.pause(),
  };
}

function moveTo(voice: HTMLAudioElement, seconds: number) {
  voice.currentTime = seconds;
}
