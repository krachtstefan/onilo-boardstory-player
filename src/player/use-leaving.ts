import { type ShouldBlockFn, useBlocker, useRouter } from "@tanstack/react-router";
import { useEffect, useEffectEvent } from "react";
import type { Recording } from "./use-recording";

const isTraversal = (action: string) =>
  action === "BACK" || action === "FORWARD" || action === "GO";

const leavesPlayer: ShouldBlockFn = ({ action, current, next }) =>
  !isTraversal(action) || current.pathname !== next.pathname;

/**
 * Keeps a child from losing a take by leaving the page. A running take stops first. If there is
 * something to lose then, `asks` is true until `leave`, `stay` or a return to the player. For a
 * reload or a closed tab, the same blocker shows the browser's own warning.
 */
export function useLeaving({ attempt, send, stop }: Pick<Recording, "attempt" | "send" | "stop">) {
  const { phase } = attempt;
  const hasNothing = phase === "idle" || (phase === "requesting" && !attempt.previous);
  const { history } = useRouter();
  const {
    status,
    action: blockedAction,
    current,
    proceed,
    reset,
  } = useBlocker({
    shouldBlockFn: leavesPlayer,
    withResolver: true,
    disabled: hasNothing,
  });
  const isLeaving = status === "blocked";
  const settle = useEffectEvent((reached: typeof phase) => {
    if (reached === "requesting") send({ type: "cancel" });
    else if (reached === "recording") stop();
    // The take was too short to keep, or it was submitted a moment ago.
    else if (reached === "idle") proceed?.();
  });
  useEffect(() => {
    if (isLeaving) settle(phase);
  }, [isLeaving, phase]);
  useEffect(() => {
    if (status !== "blocked" || !isTraversal(blockedAction)) return undefined;
    return history.subscribe(({ action, location }) => {
      // The browser is back at the player. Finish the pending step without rewinding history.
      if (isTraversal(action.type) && location.pathname === current.pathname) proceed();
    });
  }, [blockedAction, current, history, proceed, status]);
  return {
    asks: isLeaving && phase === "reviewing",
    leave: () => proceed?.(),
    stay: () => reset?.(),
  };
}

export type Leaving = ReturnType<typeof useLeaving>;
