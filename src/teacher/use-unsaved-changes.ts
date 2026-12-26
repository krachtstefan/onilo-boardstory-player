import { useBlocker } from "@tanstack/react-router";

const always = () => true;

/**
 * Holds back Back, Forward and links while there is something to lose. `isLeaving` is true until
 * `leave` or `stay`. For a reload or a closed tab, the same blocker shows the browser's own warning.
 */
export function useUnsavedChanges(hasChanges: boolean) {
  const { status, proceed, reset } = useBlocker({
    shouldBlockFn: always,
    withResolver: true,
    disabled: !hasChanges,
  });
  return {
    isLeaving: status === "blocked",
    leave: () => proceed?.(),
    stay: () => reset?.(),
  };
}
