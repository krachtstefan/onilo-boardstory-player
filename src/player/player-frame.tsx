import { HomeLink } from "@/components/home-link";
import { OniloLogo } from "@/components/onilo-logo";
import { t } from "@/i18n";
import { type Section, type StoryPosition, positionAt } from "@/sections";
import { type MediaPlayerInstance, useMediaState } from "@vidstack/react";
import {
  type ComponentProps,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { PlaybackPolicy } from "./playback-policy";
import { PlayerMessage } from "./player-message";
import { StoryPlayer, StoryVideo } from "./story-player";

/** What the frame knows and the controls need. */
export type PlayerView = {
  position: StoryPosition;
  videoUrl: string | undefined;
  /** Whether the video can play. Until then and after an error, the controls are disabled. */
  ready: boolean;
  settingsOpen: boolean;
  onSettingsOpenChange: (open: boolean) => void;
  /** Gets the focus when the video is loaded again. */
  playKey: RefObject<HTMLButtonElement | null>;
};

type FrameProps = {
  /** `videoUrl` is undefined while a stored video is being read. */
  story: { title: string; videoUrl: string | undefined; sections: readonly Section[] };
  policy: PlaybackPolicy;
  sound?: ComponentProps<typeof StoryPlayer>["sound"];
  /** As in StoryPlayer. "Nochmal versuchen" hands over a new player. */
  onPlayer?: ComponentProps<typeof StoryPlayer>["onPlayer"];
  children: (view: PlayerView) => ReactNode;
};

/**
 * Everything outside the controls: logo, way home, title and the video itself. Keep one instance
 * mounted for listening, recording and review, so the video neither reloads nor moves. Only
 * "Nochmal versuchen" replaces the player.
 */
export function PlayerFrame(props: FrameProps) {
  const [retries, setRetries] = useState(0);
  return (
    <Frame
      key={retries}
      {...props}
      isRetry={retries > 0}
      onRetry={() => setRetries((count) => count + 1)}
    />
  );
}

function Frame({
  story,
  policy,
  sound,
  onPlayer,
  children,
  isRetry,
  onRetry,
}: FrameProps & { isRetry: boolean; onRetry: () => void }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [playFailed, setPlayFailed] = useState(false);
  const [player, setPlayer] = useState<MediaPlayerInstance | null>(null);
  const handOver = useCallback(
    (next: MediaPlayerInstance | null) => {
      setPlayer(next);
      onPlayer?.(next);
    },
    [onPlayer],
  );
  const canPlay = useMediaState("canPlay", { current: player });
  const mediaError = useMediaState("error", { current: player });
  const status = mediaError || playFailed ? "failed" : canPlay ? "ready" : "loading";
  const playKey = useRef<HTMLButtonElement>(null);
  // The button that was pressed is gone. This runs once per retry, not when the phase changes.
  useEffect(() => {
    if (isRetry) playKey.current?.focus();
  }, [isRetry]);
  return (
    <div className="relative flex h-svh min-h-svh flex-col items-center pt-3.5 pb-3 [@media(max-height:540px)]:py-1.5">
      {/* On short screens the home key shares the title row. */}
      <header className="mx-4 mb-4 flex items-center gap-4 self-start min-[1201px]:absolute min-[1201px]:top-7.5 min-[1201px]:left-4 min-[1201px]:m-0 min-[1201px]:flex-col min-[1201px]:items-start short-player:absolute short-player:top-4 short-player:right-[max(36px,50vw-380px)] short-player:z-10 short-player:m-0 short-player:[&_img]:hidden">
        <OniloLogo />
        <HomeLink />
      </header>
      {/* As large as the window allows with the controls in view, but never too narrow for them. */}
      <main className="min-h-0 w-[max(min(100vw-32px,800px),min(1120px,100vw-32px,(100svh-360px)*16/9+24px))] flex-1 min-[1201px]:w-[max(800px,min(1120px,100vw-344px,(100svh-292px)*16/9+24px))]">
        <StoryPlayer
          title={story.title}
          videoUrl={story.videoUrl}
          policy={policy}
          sound={sound}
          settingsOpen={settingsOpen}
          onPlayer={handOver}
          playBlocked={status !== "ready"}
          onPlayFail={(error) => {
            // A pause or a source change can interrupt an outstanding play request.
            if (error.name !== "AbortError") setPlayFailed(true);
          }}
          className="max-h-full gap-2.5 rounded-3xl border-2 bg-card p-2.5 shadow-frame [@media(max-height:540px)]:gap-1.5 [@media(max-height:540px)]:py-1.5"
        >
          <StoryContent
            story={story}
            status={status}
            toggleOnClick={policy.phase === "listening" && status === "ready"}
            onRetry={onRetry}
          >
            {(position) =>
              children({
                position,
                videoUrl: story.videoUrl,
                ready: status === "ready",
                settingsOpen,
                onSettingsOpenChange: setSettingsOpen,
                playKey,
              })
            }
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
  toggleOnClick,
  onRetry,
  children,
}: ComponentProps<typeof PlayerMessage> & {
  story: FrameProps["story"];
  toggleOnClick: boolean;
  children: (position: StoryPosition) => ReactNode;
}) {
  const currentTime = useMediaState("currentTime");
  const duration = useMediaState("duration");
  const position = positionAt(story.sections, currentTime, duration);
  return (
    <>
      <div className="flex min-h-11 shrink-0 items-center justify-between gap-6 px-3 max-[760px]:flex-col max-[760px]:items-start max-[760px]:gap-0 short-player:min-h-14 short-player:pr-40 group-data-fullscreen/player:short-player:pr-3">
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
        toggleOnClick={toggleOnClick}
        className="min-h-0 rounded-xl [&_video]:absolute [&_video]:inset-0"
      >
        <PlayerMessage status={status} onRetry={onRetry} />
      </StoryVideo>
      <div className="shrink-0 rounded-xl bg-background px-3 pt-1.5 pb-2.5 [@media(max-height:540px)]:py-1">
        {children(position)}
      </div>
    </>
  );
}
