import { exampleStory } from "@/example-story";
import type { Attempt, Listening } from "@/player/attempt";
import { MainAction } from "@/player/main-action";
import type { PlaybackSpeed } from "@/player/playback-speed";
import { PlayerControls, PlayerFrame } from "@/player/player-frame";
import { PlayerKey, PlayerKeys } from "@/player/player-key";
import { RecordingStatus } from "@/player/recording-status";
import { RecordingTimeline } from "@/player/recording-timeline";
import { SoundKeys } from "@/player/sound-keys";
import { StoryProgress, StoryTimeline } from "@/player/story-timeline";
import { TransportKeys } from "@/player/transport-keys";
import { pauseAndSeek, passageControls, usePassageBounds } from "@/player/use-passage-playback";
import { useRecording } from "@/player/use-recording";
import type { StoryPosition } from "@/sections";
import { useMediaPlayer, useMediaRemote, useMediaState } from "@vidstack/react";
import { MicIcon, SendHorizontalIcon, Trash2Icon } from "lucide-react";
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from "react";
import { demoPassage, microphoneLevels, voiceLevels } from "./fixtures";

/** Example data for a screen opened directly, without the steps before it. */
function preview(phase: Attempt["phase"]): Attempt {
  const listening: Listening = { phase: "listening", speed: 1 };
  if (phase === "listening") return listening;
  if (phase === "review") return { phase, passage: demoPassage };
  return { phase, start: demoPassage.start, speed: demoPassage.speed, fallback: listening };
}

/**
 * Listening, recording and review around one mounted player. Playback is real. The microphone is
 * simulated, so review plays the story's own narration where the child's voice belongs.
 */
export function StudentScreen({
  initialPhase,
  onNote,
}: {
  initialPhase: Attempt["phase"];
  /** Explains a step that later tickets make real. A new phase clears it. */
  onNote: (note: string) => void;
}) {
  const [attempt, setAttempt] = useState(() => preview(initialPhase));
  const [settingsOpen, setSettingsOpen] = useState(false);
  function change(next: Attempt) {
    setAttempt(next);
    if (next.phase !== attempt.phase) onNote("");
  }
  return (
    <PlayerFrame story={exampleStory} policy={attempt} settingsOpen={settingsOpen}>
      {(position) => (
        <StudentConsole
          position={position}
          attempt={attempt}
          change={change}
          onNote={onNote}
          onSettingsOpenChange={setSettingsOpen}
        />
      )}
    </PlayerFrame>
  );
}

/** What one phase puts into the console. */
type PhaseView = {
  timeline: ReactNode;
  keys: ReactNode;
  main: ComponentProps<typeof MainAction>;
  announcement: string;
  speed: PlaybackSpeed;
  onSpeedChange?: (speed: PlaybackSpeed) => void;
};

function StudentConsole({
  position,
  attempt,
  change,
  onNote,
  onSettingsOpenChange,
}: {
  position: StoryPosition;
  attempt: Attempt;
  change: (attempt: Attempt) => void;
  onNote: (note: string) => void;
  onSettingsOpenChange: (open: boolean) => void;
}) {
  const player = useMediaPlayer();
  const remote = useMediaRemote();
  const canPlay = useMediaState("canPlay");
  const paused = useMediaState("paused");
  const section = useRef<HTMLElement>(null);
  const mainAction = useRef<HTMLButtonElement>(null);
  usePassageBounds(attempt.phase === "review" ? attempt.passage : null);
  const stop = useRecording(
    canPlay ? player : null,
    attempt.phase === "recording" ? attempt : null,
    change,
    onNote,
  );

  /** Review keys go away with their phase, and Safari doesn't focus a clicked button. */
  function changeAndFocus(next: Attempt) {
    change(next);
    mainAction.current?.focus();
  }

  function phaseView(): PhaseView {
    if (attempt.phase === "listening") {
      const { speed } = attempt;
      return {
        timeline: <StoryTimeline position={position} videoUrl={exampleStory.videoUrl} />,
        keys: <TransportKeys position={position} />,
        main: {
          action: "record",
          label: "Vorlesen und aufnehmen",
          onClick: () =>
            changeAndFocus({ phase: "recording", start: position.time, speed, fallback: attempt }),
        },
        announcement: "",
        speed,
        onSpeedChange: (next) => change({ phase: "listening", speed: next }),
      };
    }
    if (attempt.phase === "recording") {
      const { start, speed } = attempt;
      return {
        timeline: <StoryProgress position={position} />,
        keys: <SimulatedRecordingStatus elapsed={(position.time - start) / speed} />,
        main: { action: "stop", label: "Aufnahme stoppen", onClick: stop },
        announcement: "Die Aufnahme läuft.",
        speed,
      };
    }
    const { start, speed } = attempt.passage;
    const { elapsed, duration, playing, seek, toggle } = passageControls(attempt.passage, {
      currentTime: position.time,
      paused,
      remote,
    });
    const leave = () => {
      if (player) pauseAndSeek(player, start);
      changeAndFocus({ phase: "listening", speed });
    };
    return {
      timeline: (
        <RecordingTimeline
          label="Zeitleiste deiner Aufnahme"
          levels={voiceLevels.slice(0, 58)}
          elapsed={elapsed}
          duration={duration}
          onSeek={seek}
        />
      ),
      keys: (
        <ReviewKeys
          onDelete={leave}
          onRetry={() => changeAndFocus({ phase: "recording", start, speed, fallback: attempt })}
          onSubmit={() => {
            leave();
            onNote("Hier wäre die Aufnahme abgegeben. Das Speichern folgt mit #7.");
          }}
        />
      ),
      main: {
        action: playing ? "pause" : "play",
        label: playing ? "Pause" : "Aufnahme anhören",
        onClick: toggle,
      },
      announcement: "Die Aufnahme ist fertig. Du kannst sie jetzt anhören.",
      speed,
    };
  }

  const view = phaseView();
  return (
    <section ref={section} aria-label="Steuerung">
      {view.timeline}
      <PlayerControls
        start={view.keys}
        main={<MainAction ref={mainAction} {...view.main} />}
        end={
          <SoundKeys
            speed={view.speed}
            onSpeedChange={view.onSpeedChange}
            onOpenChange={onSettingsOpenChange}
            container={section}
          />
        }
      />
      <output className="sr-only">{view.announcement}</output>
    </section>
  );
}

function ReviewKeys({
  onDelete,
  onRetry,
  onSubmit,
}: {
  onDelete: () => void;
  onRetry: () => void;
  onSubmit: () => void;
}) {
  return (
    <PlayerKeys>
      <PlayerKey tone="destructive" icon={<Trash2Icon />} label="Löschen" onClick={onDelete} />
      <PlayerKey
        tone="record"
        icon={<MicIcon className="[&_rect]:fill-current" />}
        label="Nochmal"
        aria-label="Nochmal vorlesen"
        onClick={onRetry}
      />
      <PlayerKey
        tone="submit"
        icon={<SendHorizontalIcon className="fill-current stroke-none" />}
        label="Abgeben"
        onClick={onSubmit}
      />
    </PlayerKeys>
  );
}

function SimulatedRecordingStatus({ elapsed }: { elapsed: number }) {
  const [levels, setLevels] = useState(microphoneLevels);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = setInterval(
      () => setLevels((current) => [...current.slice(1), ...current.slice(0, 1)]),
      120,
    );
    return () => clearInterval(timer);
  }, []);
  return <RecordingStatus levels={levels} elapsed={elapsed} />;
}
