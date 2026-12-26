import {
  MediaPlayer,
  type MediaPlayerInstance,
  type MediaPlayerProps,
  MediaProvider,
  type MediaSeekedEvent,
  isVideoProvider,
  useMediaPlayer,
  useMediaRemote,
} from "@vidstack/react";
import { cn } from "cn";
import { type ReactNode, useCallback, useMemo } from "react";
import { type PlaybackPolicy, playbackProps } from "./playback-policy";
import { playerShortcuts } from "./player-shortcuts";

/**
 * Two seconds into playback Vidstack hides idle controls: it takes the focus away from them and
 * swallows the next key press. Our controls always stay visible, so they never go idle.
 */
function keepControls(player: MediaPlayerInstance) {
  player.controls.canIdle = false;
}

/**
 * Vidstack 1.15.7 reports the end as the position while a video counts as ended, and checks that
 * same position to see whether a seek has left the end. So it would stay there until playback.
 */
function leaveEnd(time: number, { target: player }: MediaSeekedEvent) {
  const { ended, duration, realCurrentTime } = player.$state;
  if (ended() && time < duration() - 0.1) ended.set(false);
  // It also counts every seek into the last second as the end, a moment after this event.
  setTimeout(() => {
    const { provider } = player;
    if (!isVideoProvider(provider) || provider.video.seeking) return;
    const { video } = provider;
    // Chrome on Linux sometimes stands exactly at the end after a seek and doesn't call it ended.
    ended.set(video.ended || video.currentTime >= video.duration);
    realCurrentTime.set(video.currentTime);
  });
}

/** Vidstack's player with what every screen here needs: steady controls and room for them. */
export function StoryPlayer({
  videoUrl,
  className,
  policy,
  sound,
  settingsOpen = false,
  load = "visible",
  onPlayer,
  onPlayFail,
  playBlocked,
  title,
  children,
}: {
  /** Undefined while a stored video is being read. The player already takes its space. */
  videoUrl: string | undefined;
  title: string;
  className: string;
  policy: PlaybackPolicy;
  sound?:
    | Pick<
        MediaPlayerProps,
        "volume" | "muted" | "onVolumeChange" | "onMediaMuteRequest" | "onMediaUnmuteRequest"
      >
    | undefined;
  settingsOpen?: boolean;
  /** By default the video waits until someone scrolls to it. */
  load?: "visible" | "eager";
  /** Hands the player to parts of the page outside of it. Has to be stable, such as a state setter. */
  onPlayer?: (player: MediaPlayerInstance | null) => void;
  onPlayFail?: MediaPlayerProps["onPlayFail"];
  playBlocked?: boolean;
  children: ReactNode;
}) {
  const source = useMemo<NonNullable<MediaPlayerProps["src"]>>(
    () => (videoUrl ? { src: videoUrl, type: "video/mp4" } : ""),
    [videoUrl],
  );
  const ref = useCallback(
    (player: MediaPlayerInstance | null) => {
      if (player) keepControls(player);
      onPlayer?.(player);
    },
    [onPlayer],
  );
  return (
    <MediaPlayer
      ref={ref}
      load={load}
      onSeeked={leaveEnd}
      onPlayFail={onPlayFail}
      title={title}
      aria-label={title}
      keyShortcuts={playerShortcuts}
      {...sound}
      {...playbackProps(policy, settingsOpen, playBlocked)}
      src={source}
      playsInline
      // Clicking the player focuses it for the shortcuts. Tab goes straight to the controls.
      tabIndex={-1}
      className={cn(
        "group/player flex aspect-auto cursor-default flex-col items-stretch data-fullscreen:h-screen data-fullscreen:rounded-none data-fullscreen:border-0",
        className,
      )}
    >
      {children}
    </MediaPlayer>
  );
}

/** The whole picture, never cropped. In fullscreen it takes the space the controls leave. */
export function StoryVideo({
  className,
  toggleOnClick = false,
  children,
}: {
  className?: string;
  toggleOnClick?: boolean;
  /** Lies over the picture. */
  children?: ReactNode;
}) {
  const player = useMediaPlayer();
  const remote = useMediaRemote();
  return (
    <MediaProvider
      onClick={toggleOnClick ? () => remote.togglePaused() : undefined}
      // Vidstack loads the video through a <source> element but only listens to the <video>. If the
      // file can't be loaded, the browser tells the <source> alone, with an event that doesn't bubble.
      onErrorCapture={({ target }) => {
        if (!(target instanceof HTMLSourceElement)) return;
        player?.$state.error.set({ code: 4, message: "The video can't be loaded" });
      }}
      className={cn(
        "relative aspect-video h-auto w-full overflow-hidden rounded-none bg-accent-strong group-data-fullscreen/player:aspect-auto group-data-fullscreen/player:min-h-0 group-data-fullscreen/player:flex-1 [&_video]:size-full [&_video]:object-contain",
        toggleOnClick && "cursor-pointer",
        className,
      )}
    >
      {children}
    </MediaProvider>
  );
}
