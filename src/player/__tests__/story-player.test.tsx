import { act, cleanup, render, waitFor } from "@testing-library/react";
import { type MediaPlayerInstance, useMediaPlayer, useMediaState } from "@vidstack/react";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import { fakeMedia } from "@/test/fake-media";
import { StoryPlayer, StoryVideo } from "../story-player";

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

test("a jump to the end counts as the end, even if the browser doesn't say so", async () => {
  const media = fakeMedia();
  onTestFinished(() => media.restore());
  // Chrome on Linux sometimes stands exactly at the end after a jump and still says false.
  vi.spyOn(HTMLVideoElement.prototype, "ended", "get").mockReturnValue(false);
  let player: MediaPlayerInstance | null = null;
  const { container } = render(
    <StoryPlayer
      title="Test"
      videoUrl="/story.mp4"
      className="story"
      load="eager"
      policy={{ phase: "listening", speed: 1 }}
      onPlayer={(next) => (player = next)}
    >
      <StoryVideo />
    </StoryPlayer>,
  );
  await waitFor(() => expect(player?.$state.canSeek()).toBe(true));
  const video = container.querySelector("video");
  async function jumpTo(time: number) {
    await act(async () => {
      if (player) player.currentTime = time;
      // Vidstack and the player each settle the end a moment after the jump.
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(video?.currentTime).toBe(time);
    return player?.$state.ended();
  }
  expect(await jumpTo(40)).toBe(true);
  expect(await jumpTo(39.5)).toBe(false);
});
