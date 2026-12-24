import { renderHook } from "@testing-library/react";
import { expect, test, vi } from "vite-plus/test";
import { passageControls, usePassageBounds } from "./use-passage-playback";

const player = vi.hoisted(() => ({
  paused: true,
  currentTime: 0,
  pause: vi.fn<() => Promise<void>>(async () => {}),
  subscribe: vi.fn<() => () => void>(() => () => {}),
}));
vi.mock("@vidstack/react", () => ({ useMediaPlayer: () => player, useMediaState: () => true }));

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

test("controls count in recording time and restart at the end", () => {
  const remote = {
    play: vi.fn<() => void>(),
    pause: vi.fn<() => void>(),
    seek: vi.fn<(time: number) => void>(),
  };
  const middle = passageControls(passage, { currentTime: 75, paused: true, remote });
  expect(middle).toMatchObject({ duration: 40, elapsed: 20, playing: false });
  middle.toggle();
  expect(remote.seek).not.toHaveBeenCalled();
  middle.seek(20);
  expect(remote.seek).toHaveBeenLastCalledWith(75);
  passageControls(passage, { currentTime: 90, paused: true, remote }).toggle();
  expect(remote.seek).toHaveBeenLastCalledWith(60);
  expect(remote.play).toHaveBeenCalledTimes(2);
});
