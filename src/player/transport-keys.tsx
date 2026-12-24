import { t } from "@/i18n";
import type { StoryPosition } from "@/sections";
import { useMediaRemote, useMediaState } from "@vidstack/react";
import { PauseIcon, PlayIcon } from "lucide-react";
import { NextIcon, PreviousIcon } from "./icons";
import { PlayerKey, PlayerKeys } from "./player-key";

/** Zurück, Pause and Vor. Both jumps always land on the start of an Abschnitt. */
export function TransportKeys({ position }: { position: StoryPosition }) {
  const remote = useMediaRemote();
  const paused = useMediaState("paused");
  const { previous, next, sections } = position;
  const explanation = sections.length === 0 ? t("player.noSections") : undefined;
  return (
    <PlayerKeys>
      <PlayerKey
        icon={<PreviousIcon />}
        label={t("player.previous")}
        aria-label={
          previous === null
            ? t("player.previous")
            : t("player.previousSection", { number: previous.number })
        }
        title={explanation}
        disabled={previous === null}
        onClick={() => previous !== null && remote.seek(previous.start)}
      />
      <PlayerKey
        tone="primary"
        icon={
          paused ? <PlayIcon className="fill-current" /> : <PauseIcon className="fill-current" />
        }
        label={paused ? t("player.play") : t("player.pause")}
        onClick={() => remote.togglePaused()}
      />
      <PlayerKey
        icon={<NextIcon />}
        label={t("player.next")}
        aria-label={
          next === null ? t("player.next") : t("player.nextSection", { number: next.number })
        }
        title={explanation}
        disabled={next === null}
        onClick={() => next !== null && remote.seek(next.start)}
      />
    </PlayerKeys>
  );
}
