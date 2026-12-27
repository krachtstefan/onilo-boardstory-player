import { renderHook } from "@testing-library/react";
import { expect, test, vi } from "vite-plus/test";
import { passageControls, usePassageBounds } from "../use-passage-playback";

const player = vi.hoisted(() => ({
  paused: true,
  currentTime: 0,
  pause: vi.fn<() => Promise<void>>(async () => {}),
  subscribe: vi.fn<
    (report: (state: { paused: boolean; currentTime: number }) => void) => () => void
  >(() => () => {}),
}));
vi.mock("@vidstack/react", () => ({
  isVideoProvider: () => false,
  useMediaPlayer: () => player,
  useMediaState: () => true,
}));

const passage = { start: 60, end: 90, speed: 0.75 } as const;

test("an equal passage loaded again does not restart playback", () => {
  const { rerender, unmount } = renderHook((current) => usePassageBounds(current), {
    initialProps: { ...passage },
  });
  expect(player.currentTime).toBe(60);
  player.currentTime = 75;
  rerender({ ...passage });
  expect(player.currentTime).toBe(75);
  unmount();
});

test("playback stops at the end, but not because of a time reported late", () => {
  const { unmount } = renderHook(() => usePassageBounds(passage));
  const report = player.subscribe.mock.lastCall?.[0];
  report?.({ paused: false, currentTime: 90 });
  expect(player.pause).not.toHaveBeenCalled();
  player.currentTime = 90;
  report?.({ paused: false, currentTime: 90 });
  expect(player.pause).toHaveBeenCalledOnce();
  unmount();
});

test("controls count in recording time and restart at the end", () => {
  const remote = {
    play: vi.fn<() => void>(),
    pause: vi.fn<() => void>(),
    seek: vi.fn<(time: number) => void>(),
  };
  const controlsAt = (currentTime: number, exact = currentTime) =>
    passageControls(passage, {
      player: { provider: null, currentTime: exact },
      currentTime,
      paused: true,
      remote,
    });
  const middle = controlsAt(75);
  expect(middle).toMatchObject({ duration: 40, elapsed: 20, playing: false });
  middle.toggle();
  expect(remote.seek).not.toHaveBeenCalled();
  middle.seek(20);
  expect(remote.seek).toHaveBeenLastCalledWith(75);
  controlsAt(90).toggle();
  expect(remote.seek).toHaveBeenLastCalledWith(60);
  expect(remote.play).toHaveBeenCalledTimes(2);
  // Stepped back from the end, but that isn't reported yet.
  remote.seek.mockClear();
  controlsAt(90, 85).toggle();
  expect(remote.seek).not.toHaveBeenCalled();
});
