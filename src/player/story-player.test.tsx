import { act, cleanup, render } from "@testing-library/react";
import { type MediaPlayerInstance, useMediaPlayer, useMediaState } from "@vidstack/react";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { StoryPlayer } from "./story-player";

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

test("a seek away from the end of the story shows the new position", async () => {
  let player: MediaPlayerInstance | null = null;
  function Position() {
    player = useMediaPlayer();
    return <output>{useMediaState("currentTime")}</output>;
  }
  const { getByRole } = render(
    <StoryPlayer
      title="Test"
      videoUrl="/story.mp4"
      className="story"
      policy={{ phase: "listening", speed: 1 }}
    >
      <Position />
    </StoryPlayer>,
  );
  const seekTo = async (time: number) => {
    await act(async () => {
      player?.$state.realCurrentTime.set(time);
      player?.dispatch("seeked", { detail: time });
    });
  };
  await act(async () => {
    player?.$state.providedDuration.set(40);
    player?.$state.ended.set(true);
  });
  await seekTo(40);
  expect(getByRole("status").textContent).toBe("40");
  await seekTo(10);
  expect(getByRole("status").textContent).toBe("10");
});
