import type { MediaPlayRequestEvent } from "@vidstack/react";
import type { Passage } from "@/passage";
import type { PlaybackSpeed } from "@/playback-speed";

export type PlaybackPolicy =
  | { phase: "listening"; speed: PlaybackSpeed }
  /** From the first request for the microphone until the audio has arrived. */
  | { phase: "recording"; speed: PlaybackSpeed }
  | { phase: "review"; passage: Passage };

// Vidstack 1.15.7 sends non-cancelable Media Session requests. Stop delivery to
// its request manager as well as preventing the default on ordinary requests.
function block(event: Event) {
  event.preventDefault();
  event.stopImmediatePropagation();
}

/** Attach all handlers on mount, before Vidstack registers its own listeners. */
export function playbackProps(policy: PlaybackPolicy, settingsOpen: boolean, playBlocked = false) {
  function seek(time: number, event: Event) {
    if (policy.phase === "listening") return;
    if (policy.phase === "review" && time >= policy.passage.start && time <= policy.passage.end)
      return;
    block(event);
  }

  return {
    playbackRate: policy.phase === "review" ? policy.passage.speed : policy.speed,
    keyDisabled: policy.phase !== "listening" || settingsOpen,
    onMediaSeekRequest: seek,
    onMediaSeekingRequest: seek,
    onMediaPlayRequest(event: MediaPlayRequestEvent) {
      // Vidstack 1.15.7 takes a seek into the last second for the end and starts playback.
      // A take starts the video itself, once the microphone is on.
      if (playBlocked || policy.phase === "recording" || event.trigger?.type === "seeked") {
        block(event);
      }
    },
    onMediaPauseRequest(event: Event) {
      if (policy.phase === "recording") block(event);
    },
    onMediaRateChangeRequest(_rate: number, event: Event) {
      if (policy.phase !== "listening") block(event);
    },
  };
}
