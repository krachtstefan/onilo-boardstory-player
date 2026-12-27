import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { positionAt } from "@/sections";
import { StoryPlayer } from "../story-player";
import { StoryProgress, StoryTimeline } from "../story-timeline";

beforeEach(() => {
  // jsdom has no layout. Keep Vidstack's visibility-based loading idle.
  class Observer {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("ResizeObserver", Observer);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("the slider speaks German again after a take that never moved the video", async () => {
  const position = positionAt([{ start: 0 }, { start: 10, title: "Willkommen!" }], 12, 40);
  const german = "Abschnitt 2 von 2, Willkommen!, 12 Sekunden von 40 Sekunden";
  const page = (recording: boolean) => (
    <StoryPlayer
      title="Test"
      videoUrl="/story.mp4"
      className="story"
      policy={{ phase: "listening", speed: 1 }}
    >
      {recording ? (
        <StoryProgress position={position} />
      ) : (
        <StoryTimeline position={position} videoUrl="/story.mp4" />
      )}
    </StoryPlayer>
  );
  const { getByRole, rerender } = render(page(false));
  const spoken = (role: "slider" | "progressbar") => getByRole(role).getAttribute("aria-valuetext");
  await waitFor(() => expect(spoken("slider")).toBe(german));
  rerender(page(true));
  expect(spoken("progressbar")).toBe(german);
  rerender(page(false));
  await waitFor(() => expect(spoken("slider")).toBe(german));
});
