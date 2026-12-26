import { useBlocker } from "@tanstack/react-router";
import { useEffect, useEffectEvent } from "react";
import type { Recording } from "./use-recording";

const always = () => true;

/**
 * Keeps a child from losing a take by leaving the page. A running take stops first. If there is
 * something to lose then, `asks` is true until `leave` or `stay`. For a reload or a closed tab, the
 * same blocker shows the browser's own warning.
 */
export function useLeaving({ attempt, send, stop }: Pick<Recording, "attempt" | "send" | "stop">) {
  const { phase } = attempt;
  const hasNothing = phase === "idle" || (phase === "requesting" && !attempt.previous);
  const { status, proceed, reset } = useBlocker({
    shouldBlockFn: always,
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
  return {
    asks: isLeaving && phase === "reviewing",
    leave: () => proceed?.(),
    stay: () => reset?.(),
  };
}

export type Leaving = ReturnType<typeof useLeaving>;
