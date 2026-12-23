import { OniloLogo } from "@/components/onilo-logo";
import { type Section, type Story, chapterAt, sectionIndexAt } from "@/sections";
import { Link } from "@tanstack/react-router";
import { type MediaPlayerProps, useMediaState } from "@vidstack/react";
import { HouseIcon } from "lucide-react";
import type { ReactNode } from "react";
import { playerShortcuts } from "./playback-speed";
import { StoryPlayer, StoryVideo } from "./story-player";

/**
 * Everything outside the controls: logo, way home, title and the video itself. Keep one instance
 * mounted for listening, recording and review, so the video neither reloads nor moves.
 *
 * `locked` protects a running recording. It switches off shortcuts and cancels every request to
 * pause, seek or change speed, including those from media keys and the browser's media controls.
 * To steer a locked player, call the player instance directly.
 */
export function PlayerFrame({
  story,
  locked = false,
  children,
  ...player
}: { story: Story; locked?: boolean; children: ReactNode } & Pick<
  MediaPlayerProps,
  "playbackRate" | "keyDisabled"
>) {
  // Vidstack handles requests in the order listeners were added. Handlers that only appear with
  // `locked` would run after its own and cancel nothing, so these are always attached.
  const cancelWhenLocked = (event: Event) => {
    if (locked) event.preventDefault();
  };
  const cancelDetailWhenLocked = (_detail: unknown, event: Event) => cancelWhenLocked(event);
  return (
    <div className="relative flex min-h-svh flex-col items-center pt-3.5 pb-3">
      <header className="mx-4 mb-4 flex items-center gap-4 self-start min-[1201px]:absolute min-[1201px]:top-7.5 min-[1201px]:left-4 min-[1201px]:m-0 min-[1201px]:flex-col min-[1201px]:items-start">
        <OniloLogo />
        <Link
          to="/"
          className="flex h-12 items-center gap-2 rounded-lg border-2 border-primary bg-card pr-3 pl-2.5 type-control whitespace-nowrap shadow-key"
        >
          <HouseIcon aria-hidden="true" className="size-5.5 text-primary" />
          Startseite
        </Link>
      </header>
      {/* As large as the window allows with the controls in view, but never too narrow for them. */}
      <main className="w-[max(min(100vw-32px,800px),min(1120px,100vw-32px,(100svh-360px)*16/9+24px))] min-[1201px]:w-[max(800px,min(1120px,100vw-344px,(100svh-292px)*16/9+24px))]">
        <StoryPlayer
          title={story.title}
          videoUrl={story.videoUrl}
          keyShortcuts={playerShortcuts}
          className="gap-2.5 rounded-3xl border-2 bg-card p-2.5 shadow-frame"
          {...player}
          keyDisabled={locked || (player.keyDisabled ?? false)}
          onMediaPauseRequest={cancelWhenLocked}
          onMediaSeekRequest={cancelDetailWhenLocked}
          onMediaSeekingRequest={cancelDetailWhenLocked}
          onMediaRateChangeRequest={cancelDetailWhenLocked}
        >
          <div className="flex min-h-11 items-center justify-between gap-6 px-3 max-[760px]:flex-col max-[760px]:items-start max-[760px]:gap-0">
            <h1 className="type-title text-primary">{story.title}</h1>
            <CurrentChapter sections={story.sections} />
          </div>
          <StoryVideo className="rounded-xl" />
          <div className="@container rounded-xl bg-background px-4 pt-1.5 pb-2.5">{children}</div>
        </StoryPlayer>
      </main>
    </div>
  );
}

/** The chapter title stays until the next one starts. Without one, count the sections. */
function CurrentChapter({ sections }: { sections: readonly Section[] }) {
  const currentTime = useMediaState("currentTime");
  const duration = useMediaState("duration");
  if (sections.length === 0) return null;
  const { title } = chapterAt(sections, currentTime, duration);
  return (
    <p className="max-w-full truncate type-chapter text-muted-foreground">
      {title ?? `Abschnitt ${sectionIndexAt(sections, currentTime) + 1} von ${sections.length}`}
    </p>
  );
}

/** One row of controls: the state's own keys, the main action, and the keys that never change. */
export function PlayerControls({
  start,
  main,
  end,
}: {
  start: ReactNode;
  main: ReactNode;
  end: ReactNode;
}) {
  return (
    <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-end @max-[720px]:grid-cols-[1fr_auto] @max-[720px]:gap-y-4">
      <div className="justify-self-start">{start}</div>
      <div className="@max-[720px]:order-first @max-[720px]:col-span-2 @max-[720px]:justify-self-center">
        {main}
      </div>
      <div className="justify-self-end">{end}</div>
    </div>
  );
}
