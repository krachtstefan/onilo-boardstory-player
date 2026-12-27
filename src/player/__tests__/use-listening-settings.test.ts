import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "vite-plus/test";
import { useListeningSettings } from "../use-listening-settings";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

test("two changes before the next render both count and are saved", () => {
  const { result } = renderHook(useListeningSettings);
  const { setSpeed, sound } = result.current;
  act(() => {
    setSpeed(0.75);
    sound.onVolumeChange({ volume: 0.4, muted: false });
    sound.onMediaMuteRequest();
  });
  const { speed, sound: changed } = result.current;
  expect([speed, changed.volume, changed.muted]).toEqual([0.75, 0.4, true]);

  const reopened = renderHook(useListeningSettings).result.current;
  expect([reopened.speed, reopened.sound.volume, reopened.sound.muted]).toEqual([0.75, 0.4, true]);
});

test("a saved speed the player doesn't offer falls back to normal", () => {
  sessionStorage.setItem("onilo.listening", JSON.stringify({ speed: 2, volume: 0.4 }));
  const { speed, sound } = renderHook(useListeningSettings).result.current;
  expect([speed, sound.volume]).toEqual([1, 0.4]);
});
