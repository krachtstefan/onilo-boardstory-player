import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { type PlaybackPolicy, playbackProps } from "../playback-policy";
import { StoryPlayer } from "../story-player";

beforeEach(() => {
  // jsdom has no layout. Keep Vidstack's visibility-based loading idle.
  class Observer {
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("ResizeObserver", Observer);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const listening = { phase: "listening", speed: 1 } as const;
const recording = { phase: "recording", speed: 0.75 } as const;
const review = { phase: "review", passage: { start: 60, end: 90, speed: 0.75 } } as const;

test("Vidstack's own Media Session callbacks cannot interrupt a take", async () => {
  const handlers = new Map<MediaSessionAction, MediaSessionActionHandler>();
  const session = {
    setActionHandler(action: MediaSessionAction, handler: MediaSessionActionHandler | null) {
      if (handler) handlers.set(action, handler);
      else handlers.delete(action);
    },
  };
  vi.stubGlobal("MediaMetadata", Object);
  Object.defineProperty(navigator, "mediaSession", { configurable: true, value: session });
  try {
    const { container, rerender } = render(player(listening));
    const host = container.querySelector(".story");
    if (!host) throw new Error("Missing Vidstack player");
    const received = vi.fn<(event: Event) => void>();
    host.addEventListener("media-pause-request", received);
    host.addEventListener("media-seek-request", received);
    await vi.waitFor(() => expect(handlers.has("pause")).toBe(true));
    const pause = handlers.get("pause");
    const seek = handlers.get("seekto");
    if (!pause || !seek) throw new Error("Missing Media Session callbacks");
    rerender(player(recording));
    pause({ action: "pause" });
    seek({ action: "seekto", seekTime: 10 });
    expect(received).not.toHaveBeenCalled();
    rerender(player(review));
    seek({ action: "seekto", seekTime: 10 });
    expect(received).not.toHaveBeenCalled();
    seek({ action: "seekto", seekTime: 70 });
    expect(received).toHaveBeenCalledOnce();
  } finally {
    cleanup();
    Reflect.deleteProperty(navigator, "mediaSession");
  }
});

function player(policy: PlaybackPolicy, playBlocked = false) {
  return (
    <StoryPlayer
      title="Test"
      videoUrl="/story.mp4"
      className="story"
      policy={policy}
      playBlocked={playBlocked}
    >
      {null}
    </StoryPlayer>
  );
}

test("blocks play requests while the player is showing a failure", () => {
  const { container, rerender } = render(player(listening));
  const host = container.querySelector(".story");
  if (!host) throw new Error("Missing Vidstack player");
  const received = vi.fn<(event: Event) => void>();
  host.addEventListener("media-play-request", received);
  rerender(player(listening, true));

  host.dispatchEvent(new Event("media-play-request", { cancelable: false }));
  expect(received).not.toHaveBeenCalled();

  rerender(player(listening));
  host.dispatchEvent(new Event("media-play-request"));
  expect(received).toHaveBeenCalledOnce();
});

test.each([true, false])("blocks recording requests even when cancelable is %s", (cancelable) => {
  const { container, rerender } = render(player(listening));
  const host = container.querySelector(".story");
  if (!host) throw new Error("Missing Vidstack player");
  const received = vi.fn<(event: Event) => void>();
  const requests = [
    "media-play-request",
    "media-seek-request",
    "media-seeking-request",
    "media-pause-request",
    "media-rate-change-request",
  ];
  for (const type of requests) host.addEventListener(type, received);
  rerender(player(recording));
  for (const type of requests) {
    const event =
      type === "media-pause-request" || type === "media-play-request"
        ? new Event(type, { cancelable })
        : new CustomEvent(type, { cancelable, detail: 10 });
    host.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(cancelable);
  }
  expect(received).not.toHaveBeenCalled();
  rerender(player(listening));
  host.dispatchEvent(new CustomEvent("media-seek-request", { detail: 10 }));
  expect(received).toHaveBeenCalledOnce();
});

test("review permits passage seeks and pause but locks the rate", () => {
  const props = playbackProps(review, false);
  expect(props.playbackRate).toBe(0.75);
  expect(props.keyDisabled).toBe(true);
  for (const time of [59, 60, 75, 90, 91]) {
    const event = new Event("media-seek-request", { cancelable: true });
    props.onMediaSeekRequest(time, event);
    expect(event.defaultPrevented).toBe(time < 60 || time > 90);
  }
  const rate = new Event("media-rate-change-request", { cancelable: true });
  props.onMediaRateChangeRequest(1, rate);
  expect(rate.defaultPrevented).toBe(true);
  const pause = new Event("media-pause-request", { cancelable: true });
  props.onMediaPauseRequest(pause);
  expect(pause.defaultPrevented).toBe(false);
  expect(playbackProps(listening, true).keyDisabled).toBe(true);
  expect(playbackProps(listening, false).keyDisabled).toBe(false);
});
