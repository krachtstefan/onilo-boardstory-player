import { useEffect, useEffectEvent } from "react";

/** Shift can change the character while a key is down, but not the code. */
const keyId = (event: KeyboardEvent) => event.code || event.key.toLowerCase();

/**
 * What happens to a pressed key. "hold" keeps it, also when it comes up, even if the focus has moved
 * by then. "swallow" only keeps this press from the browser and Vidstack. "pass" leaves it to them.
 */
type Outcome = "hold" | "swallow" | "pass";

/**
 * Handles keys before Vidstack does, whose sliders seek once an arrow comes up. While a key is held,
 * `press` also gets the event that started it. `released` runs once no held key is down anymore.
 * Returns a function that stops listening.
 */
export function captureKeys(
  target: Window | HTMLElement,
  {
    press,
    released,
  }: {
    press: (event: KeyboardEvent, first: KeyboardEvent | undefined) => Outcome;
    released?: () => void;
  },
) {
  // Two keys can be down.
  const held = new Map<string, KeyboardEvent>();

  function keyDown(event: Event) {
    if (!(event instanceof KeyboardEvent)) return;
    const id = keyId(event);
    const first = held.get(id);
    const outcome = press(event, first);
    if (outcome === "pass") return;
    if (outcome === "hold" && !first) held.set(id, event);
    event.preventDefault();
    event.stopPropagation();
  }
  function releaseAll() {
    if (!held.size) return;
    held.clear();
    released?.();
  }
  function keyUp(event: KeyboardEvent) {
    // macOS can swallow the release of a key while Cmd is down.
    if (event.key === "Meta") {
      releaseAll();
      return;
    }
    if (!held.delete(keyId(event))) return;
    event.stopPropagation();
    if (!held.size) released?.();
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  target.addEventListener("keydown", keyDown, { capture: true, signal });
  // Focus can leave the target before the key comes up.
  window.addEventListener("keyup", keyUp, { capture: true, signal });
  // The key can also go up in another window.
  window.addEventListener("blur", releaseAll, { signal });
  return () => listeners.abort();
}

/**
 * Handles ← and → on the whole page while `enabled`. `onArrow` returns whether it took the key.
 * Holding the arrow repeats it until Shift or the focus changes.
 */
export function useArrowKeys(enabled: boolean, onArrow: (event: KeyboardEvent) => boolean) {
  const act = useEffectEvent(onArrow);
  useEffect(() => {
    if (!enabled) return undefined;
    return captureKeys(window, {
      press: (event, first) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return "pass";
        if (first) {
          if (first.shiftKey === event.shiftKey && first.target === event.target) act(event);
          return "hold";
        }
        // An arrow that was already down belongs to whatever took it first.
        if (event.repeat || event.defaultPrevented) return "pass";
        if (event.altKey || event.ctrlKey || event.metaKey) return "pass";
        return act(event) ? "hold" : "pass";
      },
    });
  }, [enabled]);
}
