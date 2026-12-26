import { t } from "@/i18n";
import { type StoryPosition, positionAt } from "@/sections";
import { useMediaPlayer, useMediaRemote, useMediaState } from "@vidstack/react";
import { exactTime } from "./exact-time";
import { PauseIcon, PlayIcon, RotateCcwIcon } from "lucide-react";
import { useEffect, useEffectEvent, useRef } from "react";
import { NextIcon, PreviousIcon } from "./icons";
import { PlayerKey, PlayerKeys } from "./player-key";

/** Zurück, Pause and Vor. Both jumps always land on the start of an Abschnitt. */
export function TransportKeys({
  position,
  disabled = false,
  shortcuts = false,
  focusPlay = false,
}: {
  position: StoryPosition;
  disabled?: boolean;
  shortcuts?: boolean;
  focusPlay?: boolean;
}) {
  const play = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focusPlay) play.current?.focus();
  }, [focusPlay]);
  const remote = useMediaRemote();
  const player = useMediaPlayer();
  const paused = useMediaState("paused");
  const ended = useMediaState("ended");
  const action = ended
    ? { icon: <RotateCcwIcon />, label: t("player.retry") }
    : paused
      ? { icon: <PlayIcon className="fill-current" />, label: t("player.play") }
      : { icon: <PauseIcon className="fill-current" />, label: t("player.pause") };
  const { previous, next, sections } = position;
  const explanation = sections.length === 0 ? t("player.noSections") : undefined;
  function jump(direction: "previous" | "next" | "previousChapter" | "nextChapter") {
    if (!player || disabled) return;
    // On the second press the first seek may still be in flight.
    const destination = positionAt(sections, exactTime(player), position.duration)[direction];
    if (destination) remote.seek(destination.start);
  }

  const onArrow = useEffectEvent((event: KeyboardEvent) => {
    const { key, target } = event;
    if (key !== "ArrowLeft" && key !== "ArrowRight") return;
    if (event.altKey || event.shiftKey || event.defaultPrevented) return;
    // On a direct visit the page itself has focus until the first click or Tab.
    if (target !== document.body && !(target instanceof Element && player?.el?.contains(target)))
      return;
    const chapter = event.ctrlKey || event.metaKey;
    if (!chapter && !sections.length) return;
    // Vidstack's slider seeks on release, so consume both halves of the shortcut.
    event.preventDefault();
    event.stopPropagation();
    if (event.type === "keyup") return;
    if (chapter) jump(key === "ArrowLeft" ? "previousChapter" : "nextChapter");
    else jump(key === "ArrowLeft" ? "previous" : "next");
  });
  useEffect(() => {
    if (!shortcuts) return undefined;
    const handle = (event: KeyboardEvent) => onArrow(event);
    document.body.addEventListener("keydown", handle, true);
    document.body.addEventListener("keyup", handle, true);
    return () => {
      document.body.removeEventListener("keydown", handle, true);
      document.body.removeEventListener("keyup", handle, true);
    };
  }, [shortcuts]);

  const sectionKeys = shortcuts && sections.length > 0;
  return (
    <PlayerKeys>
      <PlayerKey
        icon={<PreviousIcon />}
        label={t("player.previous")}
        aria-keyshortcuts={sectionKeys ? "ArrowLeft" : undefined}
        aria-label={
          previous === null
            ? t("player.previous")
            : t("player.previousSection", { number: previous.number })
        }
        title={explanation}
        disabled={disabled || previous === null}
        onClick={() => jump("previous")}
      />
      <PlayerKey
        tone="primary"
        ref={play}
        disabled={disabled}
        {...action}
        onClick={() => remote.togglePaused()}
      />
      <PlayerKey
        icon={<NextIcon />}
        label={t("player.next")}
        aria-keyshortcuts={sectionKeys ? "ArrowRight" : undefined}
        aria-label={
          next === null ? t("player.next") : t("player.nextSection", { number: next.number })
        }
        title={explanation}
        disabled={disabled || next === null}
        onClick={() => jump("next")}
      />
    </PlayerKeys>
  );
}
