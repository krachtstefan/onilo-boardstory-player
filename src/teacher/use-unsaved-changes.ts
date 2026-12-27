import { useBlocker, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

type Place = { pathname: string; search: object };

const leadsAway = ({ current, next }: { current: Place; next: Place }) =>
  current.pathname !== next.pathname ||
  JSON.stringify(current.search) !== JSON.stringify(next.search);

/**
 * Holds back Back, Forward and links while there is something to lose. `isLeaving` is true until
 * `leave` or `stay`. For a reload or a closed tab, the same blocker shows the browser's own warning.
 */
export function useUnsavedChanges(hasChanges: boolean) {
  const { history } = useRouter();
  const { status, proceed, reset } = useBlocker({
    shouldBlockFn: leadsAway,
    withResolver: true,
    disabled: !hasChanges,
  });
  useEffect(() => {
    if (status !== "blocked") return undefined;
    // Back and then Forward leads here again, and nobody is leaving anymore. The router has to let
    // the first step through then. Holding it back would make it take another step or reload.
    return history.subscribe(proceed);
  }, [history, status, proceed]);
  return {
    isLeaving: status === "blocked",
    leave: () => proceed?.(),
    stay: () => reset?.(),
  };
}
