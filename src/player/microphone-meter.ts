/** How many bars the recording status has room for. */
const BARS = 21;

const still: readonly number[] = Array.from({ length: BARS }, () => 0);

/**
 * The latest levels of the microphone, oldest first. Only the recording status listens to it, so
 * the rest of the player doesn't render ten times a second.
 */
export function createMeter() {
  let levels = still;
  let count = 0;
  const listeners = new Set<() => void>();
  const set = (next: readonly number[]) => {
    levels = next;
    for (const listener of listeners) listener();
  };
  return {
    read: () => levels,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    add(level: number) {
      count += 1;
      // With reduced motion, one calm step per second still shows that the microphone works.
      if (count % 10 && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      set([...levels.slice(1), level]);
    },
    clear: () => set(still),
  };
}

export type MicrophoneMeter = ReturnType<typeof createMeter>;
