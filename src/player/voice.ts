import { type Passage, elapsedAt } from "@/passage";

/** Seconds the voice may be off when it starts or ends. */
const TOLERANCE = 0.1;
/** While both play, the video changes its pace from the first distance until it reaches the second. */
const NOTICEABLE = 0.06;
const TOGETHER = 0.03;
/** How much slower or faster the video then is. */
const NUDGE = 0.2;
/** Seconds that are too far for that, so the voice jumps. */
const FAR = 0.5;
/** A jump interrupts the voice for a moment, so it gets time to settle, in milliseconds. */
const JUMP_EVERY = 1000;
const CHECK_EVERY = 100;

/**
 * Plays a recorded voice alongside its passage. The voice starts, stops and seeks with the video,
 * always at its own natural speed. A wireless headset plays it about 0.2 seconds late in Chrome, and
 * again after every seek. So the silent video waits for the voice by playing a little slower.
 * Returns a function that ends this.
 */
export function playAlong(video: HTMLVideoElement, voice: HTMLAudioElement, passage: Passage) {
  let jumped = Number.NEGATIVE_INFINITY;
  let nudge = 0;

  function pace(next: number) {
    if (next === nudge) return;
    nudge = next;
    video.playbackRate = passage.speed * (1 + nudge);
  }

  function synchronize(seek: boolean) {
    const target = elapsedAt(passage, video.currentTime);
    // The voice can be a moment shorter than its passage.
    const isOver = voice.ended && target > voice.currentTime - TOLERANCE;
    const plays =
      !video.paused &&
      !video.seeking &&
      video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA &&
      !isOver;
    if (!plays && !voice.paused) voice.pause();
    if (!plays) pace(0);
    if (isOver || video.seeking) return;
    const ahead = voice.currentTime - target;
    const distance = Math.abs(ahead);
    if (seek ? distance > TOLERANCE : plays && distance > FAR) {
      if (seek || performance.now() - jumped >= JUMP_EVERY) {
        voice.currentTime = target;
        jumped = performance.now();
      }
      pace(0);
    } else if (plays && distance > NOTICEABLE) pace(Math.sign(ahead) * NUDGE);
    else if (distance < TOGETHER) pace(0);
    // If the browser refuses, the next check tries again.
    if (plays && voice.paused) voice.play().catch(() => {});
  }

  const listeners = new AbortController();
  const follow = () => synchronize(false);
  const align = () => synchronize(true);
  for (const type of ["playing", "pause", "seeking", "waiting"]) {
    video.addEventListener(type, follow, { signal: listeners.signal });
  }
  video.addEventListener("seeked", align, { signal: listeners.signal });
  // Events can be missing or late, for example after a stall in Safari.
  const timer = setInterval(follow, CHECK_EVERY);
  align();
  return () => {
    clearInterval(timer);
    listeners.abort();
    voice.pause();
    pace(0);
  };
}

export function setSound(
  voice: HTMLAudioElement,
  { volume, muted }: { volume: number; muted: boolean },
) {
  voice.volume = volume;
  voice.muted = muted;
}
