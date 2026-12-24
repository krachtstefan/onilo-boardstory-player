import {
  MediaPlayer,
  type MediaPlayerInstance,
  MediaProvider,
  type MediaSeekedEvent,
} from "@vidstack/react";
import { cn } from "cn";
import type { ReactNode } from "react";
import { type PlaybackPolicy, playbackProps } from "./playback-policy";
import { playerShortcuts } from "./player-shortcuts";

/**
 * Two seconds into playback Vidstack hides idle controls: it takes the focus away from them and
 * swallows the next key press. Our controls always stay visible, so they never go idle.
 */
function keepControls(player: MediaPlayerInstance | null) {
  if (player) player.controls.canIdle = false;
}

/**
 * Vidstack 1.15.7 reports the end as the position while a video counts as ended, and checks that
 * same position to see whether a seek has left the end. So it would stay there until playback.
 */
function leaveEnd(time: number, { target: player }: MediaSeekedEvent) {
  const { ended, duration } = player.$state;
  if (ended() && time < duration() - 0.1) ended.set(false);
}

/** Vidstack's player with what every screen here needs: steady controls and room for them. */
export function StoryPlayer({
  videoUrl,
  className,
  policy,
  settingsOpen = false,
  title,
  children,
}: {
  videoUrl: string;
  title: string;
  className: string;
  policy: PlaybackPolicy;
  settingsOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <MediaPlayer
      ref={keepControls}
      onSeeked={leaveEnd}
      title={title}
      keyShortcuts={playerShortcuts}
      {...playbackProps(policy, settingsOpen)}
      src={{ src: videoUrl, type: "video/mp4" }}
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
export function StoryVideo({ className }: { className?: string }) {
  return (
    <MediaProvider
      className={cn(
        "aspect-video h-auto w-full overflow-hidden rounded-none bg-accent-strong group-data-fullscreen/player:aspect-auto group-data-fullscreen/player:min-h-0 group-data-fullscreen/player:flex-1 [&_video]:size-full [&_video]:object-contain",
        className,
      )}
    />
  );
}
