import { HomeLink } from "@/components/home-link";
import { OniloLogo } from "@/components/onilo-logo";
import { t } from "@/i18n";
import { type Story, type StoryPosition, positionAt } from "@/sections";
import { useMediaState } from "@vidstack/react";
import { cn } from "cn";
import { type ComponentProps, type ReactNode, useState } from "react";
import type { PlaybackPolicy } from "./playback-policy";
import { PlayerMessage } from "./player-message";
import { StoryPlayer, StoryVideo } from "./story-player";

/**
 * Everything outside the controls: logo, way home, title and the video itself. Keep one instance
 * mounted for listening, recording and review, so the video neither reloads nor moves.
 */
export function PlayerFrame({
  story,
  policy,
  listening,
  settingsOpen,
  children,
}: {
  story: Story;
  policy: PlaybackPolicy;
  listening?: {
    sound: ComponentProps<typeof StoryPlayer>["sound"];
    onRetry: () => void;
  };
  settingsOpen: boolean;
  children: (position: StoryPosition, ready: boolean) => ReactNode;
}) {
  const [playFailed, setPlayFailed] = useState(false);
  return (
    <div
      className={cn(
        "relative flex min-h-svh flex-col items-center pt-3.5 pb-3",
        listening && "h-svh [@media(max-height:540px)]:py-1.5",
      )}
    >
      <header
        className={cn(
          "mx-4 mb-4 flex items-center gap-4 self-start min-[1201px]:absolute min-[1201px]:top-7.5 min-[1201px]:left-4 min-[1201px]:m-0 min-[1201px]:flex-col min-[1201px]:items-start",
          // On short screens the home key shares the title row.
          listening &&
            "short-player:absolute short-player:top-4 short-player:right-[max(36px,50vw-380px)] short-player:z-10 short-player:m-0 short-player:[&_img]:hidden",
        )}
      >
        <OniloLogo />
        <HomeLink />
      </header>
      {/* As large as the window allows with the controls in view, but never too narrow for them. */}
      <main className="min-h-0 w-[max(min(100vw-32px,800px),min(1120px,100vw-32px,(100svh-360px)*16/9+24px))] flex-1 min-[1201px]:w-[max(800px,min(1120px,100vw-344px,(100svh-292px)*16/9+24px))]">
        <StoryPlayer
          title={story.title}
          videoUrl={story.videoUrl}
          policy={policy}
          sound={listening?.sound}
          settingsOpen={settingsOpen}
          onPlayFail={
            listening &&
            ((error) => {
              // A pause or a source change can interrupt an outstanding play request.
              if (error.name !== "AbortError") setPlayFailed(true);
            })
          }
          className={cn(
            "gap-2.5 rounded-3xl border-2 bg-card p-2.5 shadow-frame",
            listening &&
              "max-h-full [@media(max-height:540px)]:gap-1.5 [@media(max-height:540px)]:py-1.5",
          )}
        >
          <StoryContent story={story} playFailed={playFailed} onRetry={listening?.onRetry}>
            {children}
          </StoryContent>
        </StoryPlayer>
      </main>
    </div>
  );
}

/** The chapter title stays until the next one starts. Without one, count the sections. */
function StoryContent({
  story,
  playFailed,
  onRetry,
  children,
}: {
  story: Story;
  playFailed: boolean;
  onRetry: (() => void) | undefined;
  children: (position: StoryPosition, ready: boolean) => ReactNode;
}) {
  const currentTime = useMediaState("currentTime");
  const duration = useMediaState("duration");
  const canPlay = useMediaState("canPlay");
  const error = useMediaState("error");
  const status = error || playFailed ? "failed" : canPlay ? "ready" : "loading";
  const position = positionAt(story.sections, currentTime, duration);
  return (
    <>
      <div
        className={cn(
          "flex min-h-11 shrink-0 items-center justify-between gap-6 px-3 max-[760px]:flex-col max-[760px]:items-start max-[760px]:gap-0",
          onRetry &&
            "short-player:min-h-14 short-player:pr-40 group-data-fullscreen/player:short-player:pr-3",
        )}
      >
        <h1 title={story.title} className="max-w-full truncate type-title text-primary">
          {story.title}
        </h1>
        {position.index >= 0 && (
          <p
            title={position.chapter.title}
            className="max-w-full truncate type-chapter text-muted-foreground"
          >
            {position.chapter.title ??
              t("story.sectionOfTotal", {
                number: position.index + 1,
                total: story.sections.length,
              })}
          </p>
        )}
      </div>
      {/* WebKit otherwise sizes the video before flex shrinks its frame, clipping the picture. */}
      <StoryVideo
        toggleOnClick={!!onRetry && status === "ready"}
        className="min-h-0 rounded-xl [&_video]:absolute [&_video]:inset-0"
      >
        {onRetry && <PlayerMessage status={status} onRetry={onRetry} />}
      </StoryVideo>
      <div
        className={cn(
          "@container shrink-0 rounded-xl bg-background px-3 pt-1.5 pb-2.5",
          onRetry && "[@media(max-height:540px)]:py-1",
        )}
      >
        {children(position, status === "ready")}
      </div>
    </>
  );
}

/** One row of controls: the state's own keys, the main action, and the keys that never change. */
export function PlayerControls({
  singleRow = false,
  start,
  main,
  end,
}: {
  /** Listening keys also fit on one row at 200% zoom. */
  singleRow?: boolean;
  start: ReactNode;
  main: ReactNode;
  end: ReactNode;
}) {
  return (
    <div
      className={cn(
        "mt-1 grid grid-cols-[1fr_auto_1fr] items-end",
        !singleRow && "@max-[745px]:grid-cols-[1fr_auto] @max-[745px]:gap-y-4",
      )}
    >
      <div className="justify-self-start">{start}</div>
      <div
        className={cn(
          !singleRow &&
            "@max-[745px]:order-first @max-[745px]:col-span-2 @max-[745px]:justify-self-center",
        )}
      >
        {main}
      </div>
      <div className="justify-self-end">{end}</div>
    </div>
  );
}
