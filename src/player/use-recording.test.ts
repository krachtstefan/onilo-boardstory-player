import { renderHook, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vite-plus/test";
import type { Attempt } from "./attempt";
import { takeStart, useRecording } from "./use-recording";

const retry = {
  phase: "recording",
  start: 190,
  speed: 0.75,
  fallback: { phase: "review", passage: { start: 190, end: 220, speed: 0.75 } },
} as const;

function setup(play = async () => {}) {
  const player = Object.assign(new EventTarget(), {
    currentTime: 212,
    muted: false,
    volume: 0.8,
    play,
    pause: async () => {},
  });
  const change = vi.fn<(next: Attempt) => void>();
  const note = vi.fn<(message: string) => void>();
  const hook = renderHook(() => useRecording(player, retry, change, note));
  return { player, change, note, ...hook };
}

test.each(["stop", "ended"])("%s closes the take and restores both sound settings", (reason) => {
  const { player, change, result, unmount } = setup();
  expect(player.currentTime).toBe(190);
  expect(player.muted).toBe(true);
  player.dispatchEvent(new Event("seeked"));
  player.volume = 0.1;
  player.currentTime = 205;
  if (reason === "ended") player.dispatchEvent(new Event("ended"));
  else result.current();
  expect(change).toHaveBeenCalledWith({
    phase: "review",
    passage: { start: 190, end: 205, speed: 0.75 },
  });
  unmount();
  expect(player.volume).toBe(0.8);
  expect(player.muted).toBe(false);
  player.dispatchEvent(new Event("ended"));
  expect(change).toHaveBeenCalledTimes(1);
});

test("a failed retry returns to the previous passage", async () => {
  const { change, note, unmount } = setup(async () => {
    throw new Error("Playback failed");
  });
  await waitFor(() => expect(change).toHaveBeenCalledWith(retry.fallback));
  expect(note).toHaveBeenCalledExactlyOnceWith(
    "Die Aufnahme konnte nicht starten. Versuche es noch einmal.",
  );
  unmount();
});

test("stopping before the video has jumped back returns to the previous passage", () => {
  const { player, change, result, unmount } = setup();
  // Vidstack reports the old position until the seek lands.
  player.currentTime = 212;
  result.current();
  expect(change).toHaveBeenCalledExactlyOnceWith(retry.fallback);
  unmount();
});

test("a take at the end of the story starts from the beginning", () => {
  expect(takeStart(337.28, 337.28)).toBe(0);
  expect(takeStart(336.5, 337.28)).toBe(0);
  expect(takeStart(330, 337.28)).toBe(330);
  expect(takeStart(0, 0)).toBe(0);
});
