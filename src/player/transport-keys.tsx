import { t } from "@/i18n";
import type { StoryPosition } from "@/sections";
import { useMediaPlayer, useMediaRemote, useMediaState } from "@vidstack/react";
import { PauseIcon, PlayIcon, RotateCcwIcon } from "lucide-react";
import type { Ref } from "react";
import { useArrowKeys } from "./capture-keys";
import { NextIcon, PreviousIcon } from "./icons";
import { PlayerKey, PlayerKeys } from "./player-key";
import { jumpTo } from "./story-navigation";

/**
 * Zurück, Pause and Vor. Both jumps always land on the start of an Abschnitt. With `shortcuts`, ←
 * and → do the same, and with Shift they jump by chapter.
 */
export function TransportKeys({
  position,
  disabled = false,
  shortcuts = false,
  playKey,
}: {
  position: StoryPosition;
  disabled?: boolean;
  shortcuts?: boolean;
  playKey?: Ref<HTMLButtonElement>;
}) {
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
  const arrows = shortcuts && !disabled && sections.length > 0;
  useArrowKeys(arrows, ({ key, shiftKey, target }) => {
    if (!player || !(target instanceof Element)) return false;
    // On a direct visit the page itself has focus until the first click or Tab.
    if (target !== document.body && !player.el?.contains(target)) return false;
    // There, Shift and an arrow preview a section.
    if (shiftKey && target.closest("[data-media-time-slider]")) return false;
    const back = key === "ArrowLeft";
    if (shiftKey) jumpTo(player, remote, position, back ? "previousChapter" : "nextChapter");
    else jumpTo(player, remote, position, back ? "previous" : "next");
    return true;
  });
  return (
    <PlayerKeys>
      <PlayerKey
        icon={<PreviousIcon />}
        label={t("player.previous")}
        aria-keyshortcuts={arrows ? "ArrowLeft" : undefined}
        aria-label={
          previous === null
            ? t("player.previous")
            : t("player.previousSection", { number: previous.number })
        }
        title={explanation}
        disabled={disabled || previous === null}
        onClick={() => player && jumpTo(player, remote, position, "previous")}
      />
      <PlayerKey
        tone="primary"
        ref={playKey}
        disabled={disabled}
        {...action}
        onClick={() => remote.togglePaused()}
      />
      <PlayerKey
        icon={<NextIcon />}
        label={t("player.next")}
        aria-keyshortcuts={arrows ? "ArrowRight" : undefined}
        aria-label={
          next === null ? t("player.next") : t("player.nextSection", { number: next.number })
        }
        title={explanation}
        disabled={disabled || next === null}
        onClick={() => player && jumpTo(player, remote, position, "next")}
      />
    </PlayerKeys>
  );
}
