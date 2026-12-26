import { t } from "@/i18n";
import type { StoryPosition } from "@/sections";
import { useMediaPlayer, useMediaRemote, useMediaState } from "@vidstack/react";
import { PauseIcon, PlayIcon, RotateCcwIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { NextIcon, PreviousIcon } from "./icons";
import { PlayerKey, PlayerKeys } from "./player-key";
import { jumpTo } from "./story-navigation";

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
        onClick={() => player && jumpTo(player, remote, position, "previous")}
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
        onClick={() => player && jumpTo(player, remote, position, "next")}
      />
    </PlayerKeys>
  );
}
