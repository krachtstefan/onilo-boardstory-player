import { Button } from "@/components/ui/button";
import {
  type ComponentProps,
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

type Keys = {
  shortcut: "ArrowLeft" | "ArrowRight" | "Space" | "N" | "M" | "F";
  /** Does the same, but the legend leaves it out. In lower case. */
  otherKey?: string | undefined;
  /** What a click and the key do. */
  onClick?: (() => void) | undefined;
  /** What the key does together with Shift, if that is something else. */
  onShiftKey?: (() => void) | undefined;
};

/** A button of the teacher's player that a key can press too, with the same look. */
export function KeyButton({
  ref,
  shortcut,
  otherKey,
  onClick,
  onShiftKey,
  ...props
}: Omit<ComponentProps<typeof Button>, "ref" | "onClick"> &
  Keys & { ref?: RefObject<HTMLButtonElement | null> | undefined }) {
  const ownRef = useRef<HTMLButtonElement>(null);
  const button = ref ?? ownRef;
  const isPressed = useKey(button, { shortcut, otherKey, onClick, onShiftKey });
  return (
    <Button
      ref={button}
      data-pressed={isPressed ? "" : undefined}
      aria-keyshortcuts={shortcut}
      onClick={onClick}
      {...props}
    />
  );
}

/** Milliseconds a button looks pressed at least. A quick tap would be over before anyone sees it. */
const SHORTEST_PRESS = 150;

/**
 * Lets the keys do what a click does while the focus is anywhere in the same player, and returns
 * whether the button should look pressed. Listens before Vidstack does, whose sliders keep the
 * arrows for themselves. Its own shortcuts are off in the assessment dialog. In the editor they
 * would toggle a second time.
 */
function useKey(
  button: RefObject<HTMLButtonElement | null>,
  { shortcut, otherKey, onClick, onShiftKey }: Keys,
) {
  const [isPressed, setPressed] = useState(false);
  const act = useEffectEvent((event: KeyboardEvent) => {
    if (event.shiftKey && onShiftKey) onShiftKey();
    // `button.click()` would count as a click outside of the legend and close it.
    else onClick?.();
  });
  useEffect(() => {
    const player = button.current?.closest<HTMLElement>("[data-media-player]");
    if (!player) return undefined;
    const keys = [shortcut === "Space" ? " " : shortcut.toLowerCase(), otherKey];
    // Both the key and its alternative can be down. Shift can change the character on release.
    const held = new Set<string>();
    const keyId = (event: KeyboardEvent) => event.code || event.key.toLowerCase();
    let pressedAt = 0;
    let timer: number | undefined;

    function press(event: KeyboardEvent) {
      // Caps lock turns the letters around.
      if (!keys.includes(event.key.toLowerCase()) || !isMeant(event)) return;
      event.preventDefault();
      event.stopPropagation();
      // Holding an arrow keeps stepping. Every other key acts once.
      if (event.repeat && !shortcut.startsWith("Arrow")) return;
      if (!button.current || button.current.hasAttribute("data-disabled")) return;
      held.add(keyId(event));
      window.clearTimeout(timer);
      pressedAt = performance.now();
      setPressed(true);
      act(event);
    }

    function release() {
      const rest = pressedAt + SHORTEST_PRESS - performance.now();
      timer = window.setTimeout(() => setPressed(false), Math.max(0, rest));
    }

    function releaseAll() {
      if (!held.size) return;
      held.clear();
      release();
    }

    function keyUp(event: KeyboardEvent) {
      // macOS can swallow the release of a key while Cmd is down.
      if (event.key === "Meta") {
        releaseAll();
        return;
      }
      if (!held.delete(keyId(event))) return;
      // Vidstack's sliders only move once the key is up.
      event.stopPropagation();
      if (!held.size) release();
    }

    const listeners = new AbortController();
    const { signal } = listeners;
    player.addEventListener("keydown", press, { capture: true, signal });
    // Focus can leave the player before the key comes up.
    window.addEventListener("keyup", keyUp, { capture: true, signal });
    // The key can also go up in another window.
    window.addEventListener("blur", releaseAll, { signal });
    return () => {
      listeners.abort();
      window.clearTimeout(timer);
    };
  }, [button, shortcut, otherKey]);
  return isPressed;
}

/** Whether a key goes to the button and not to the browser, another player or a slider. */
function isMeant(event: KeyboardEvent) {
  const { target } = event;
  if (!(target instanceof Element) || event.altKey || event.ctrlKey || event.metaKey) return false;
  // The space bar already presses the button that has the focus. With Shift it scrolls up.
  if (event.key === " ") return !event.shiftKey && !target.closest("button");
  // The arrows change the volume on its slider.
  return !(event.key.startsWith("Arrow") && target.closest("[data-media-volume-slider]"));
}
