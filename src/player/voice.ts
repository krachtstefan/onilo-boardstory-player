import { type Passage, elapsedAt } from "@/passage";

/** Seconds the voice may be off before it is corrected. */
const TOLERANCE = 0.1;
/** Each correction interrupts the voice for a moment, so it gets time to settle, in milliseconds. */
const CORRECT_EVERY = 1000;
const CHECK_EVERY = 100;

/**
 * Plays a recorded voice alongside its passage. The video sets the pace: the voice starts, stops
 * and seeks with it, always at its own natural speed. Returns a function that ends this.
 */
export function playAlong(video: HTMLVideoElement, voice: HTMLAudioElement, passage: Passage) {
  let corrected = Number.NEGATIVE_INFINITY;

  function follow() {
    const target = elapsedAt(passage, video.currentTime);
    // The voice can be a moment shorter than its passage.
    const isOver = voice.ended && target > voice.currentTime - TOLERANCE;
    const plays =
      !video.paused &&
      !video.seeking &&
      video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA &&
      !isOver;
    if (!plays && !voice.paused) voice.pause();
    if (isOver || video.seeking) return;
    const isOff = Math.abs(voice.currentTime - target) > TOLERANCE;
    if (isOff && (voice.paused || performance.now() - corrected >= CORRECT_EVERY)) {
      voice.currentTime = target;
      corrected = performance.now();
    }
    // If the browser refuses, the next check tries again.
    if (plays && voice.paused) voice.play().catch(() => {});
  }

  const listeners = new AbortController();
  for (const type of ["playing", "pause", "seeking", "seeked", "waiting"]) {
    video.addEventListener(type, follow, { signal: listeners.signal });
  }
  // Events can be missing or late, for example after a stall in Safari.
  const timer = setInterval(follow, CHECK_EVERY);
  follow();
  return () => {
    clearInterval(timer);
    listeners.abort();
    voice.pause();
  };
}
