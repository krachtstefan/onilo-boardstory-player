import type { MediaPlayerInstance } from "@vidstack/react";
import { createContext, use, useCallback, useSyncExternalStore } from "react";

/**
 * The player for the parts of the page outside of it. Never pass a player as a prop: React's
 * development build reads through changed props, and Vidstack's player throws when that happens.
 */
export const PlayerContext = createContext<MediaPlayerInstance | null>(null);

export type PlayerState = Pick<MediaPlayerInstance["state"], "currentTime" | "duration" | "error">;

const beforePlayer: PlayerState = { currentTime: 0, duration: 0, error: null };

/**
 * One value from the player's state. The component only renders again when that value changes, not
 * on every frame of the video. `read` has to be stable, or each render starts watching anew.
 */
export function usePlayerValue<Value extends number | boolean | string | undefined>(
  read: (state: PlayerState) => Value,
) {
  const player = use(PlayerContext);
  const subscribe = useCallback(
    (notify: () => void) =>
      player?.subscribe((state) => {
        // Vidstack watches what this function reads.
        read(state);
        notify();
      }) ?? (() => {}),
    [player, read],
  );
  return useSyncExternalStore(subscribe, () => read(player?.state ?? beforePlayer));
}

const readDuration = ({ duration }: PlayerState) => duration;

/** The length of the video, or zero until it has loaded. */
export const useDuration = () => usePlayerValue(readDuration);
