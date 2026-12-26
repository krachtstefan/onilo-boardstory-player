import { HomeLink } from "@/components/home-link";
import { OniloLogo } from "@/components/onilo-logo";
import { t } from "@/i18n";
import { type Story, type StoryPosition, positionAt } from "@/sections";
import { type MediaPlayerInstance, useMediaState } from "@vidstack/react";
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
  const [player, setPlayer] = useState<MediaPlayerInstance | null>(null);
  const canPlay = useMediaState("canPlay", { current: player });
  const mediaError = useMediaState("error", { current: player });
  const status = mediaError || playFailed ? "failed" : canPlay ? "ready" : "loading";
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
          onPlayer={setPlayer}
          playBlocked={!!listening && status !== "ready"}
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
          <StoryContent story={story} status={status} onRetry={listening?.onRetry}>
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
  status,
  onRetry,
  children,
}: {
  story: Story;
  status: ComponentProps<typeof PlayerMessage>["status"];
  onRetry: (() => void) | undefined;
  children: (position: StoryPosition, ready: boolean) => ReactNode;
}) {
  const currentTime = useMediaState("currentTime");
  const duration = useMediaState("duration");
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
