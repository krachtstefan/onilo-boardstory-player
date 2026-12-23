import type { StoryPosition } from "@/sections";
import { useMediaRemote, useMediaState } from "@vidstack/react";
import { PauseIcon, PlayIcon, SkipBackIcon, SkipForwardIcon } from "lucide-react";
import { PlayerKey, PlayerKeys } from "./player-key";

const NO_SECTIONS = "Diese Geschichte hat keine Abschnitte.";

/** Zurück, Pause and Vor. Both jumps always land on the start of an Abschnitt. */
export function TransportKeys({ position }: { position: StoryPosition }) {
  const remote = useMediaRemote();
  const paused = useMediaState("paused");
  const { previous, next, sections } = position;
  const explanation = sections.length === 0 ? NO_SECTIONS : undefined;
  return (
    <PlayerKeys>
      <PlayerKey
        icon={<SkipBackIcon className="size-6.5! fill-current" strokeWidth={2.5} />}
        label="Zurück"
        aria-label={previous === null ? "Zurück" : `Zurück zu Abschnitt ${previous.number}`}
        title={explanation}
        disabled={previous === null}
        onClick={() => previous !== null && remote.seek(previous.start)}
      />
      <PlayerKey
        tone="primary"
        icon={
          paused ? <PlayIcon className="fill-current" /> : <PauseIcon className="fill-current" />
        }
        label={paused ? "Abspielen" : "Pause"}
        onClick={() => remote.togglePaused()}
      />
      <PlayerKey
        icon={<SkipForwardIcon className="size-6.5! fill-current" strokeWidth={2.5} />}
        label="Vor"
        aria-label={next === null ? "Vor" : `Vor zu Abschnitt ${next.number}`}
        title={explanation}
        disabled={next === null}
        onClick={() => next !== null && remote.seek(next.start)}
      />
    </PlayerKeys>
  );
}
