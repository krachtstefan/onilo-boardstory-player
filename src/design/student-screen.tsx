import { exampleStory } from "@/example-story";
import type { Attempt, Listening } from "@/player/attempt";
import { PlayerConsole } from "@/player/player-console";
import { PlayerFrame } from "@/player/player-frame";
import { RecordingStatus } from "@/player/recording-status";
import { RecordingTimeline } from "@/player/recording-timeline";
import { ReviewKeys } from "@/player/review-keys";
import { StoryProgress } from "@/player/story-timeline";
import { pauseAndSeek, passageControls, usePassageBounds } from "@/player/use-passage-playback";
import { takeStart, useRecording } from "@/player/use-recording";
import type { StoryPosition } from "@/sections";
import { useMediaPlayer, useMediaRemote, useMediaState } from "@vidstack/react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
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
      {(position, ready) => (
        <StudentConsole
          position={position}
          ready={ready}
          attempt={attempt}
          change={change}
          onNote={onNote}
          settingsOpen={settingsOpen}
          onSettingsOpenChange={setSettingsOpen}
        />
      )}
    </PlayerFrame>
  );
}

function StudentConsole({
  position,
  ready,
  attempt,
  change,
  onNote,
  settingsOpen,
  onSettingsOpenChange,
}: {
  position: StoryPosition;
  ready: boolean;
  attempt: Attempt;
  change: (attempt: Attempt) => void;
  onNote: (note: string) => void;
  settingsOpen: boolean;
  onSettingsOpenChange: (open: boolean) => void;
}) {
  const player = useMediaPlayer();
  const remote = useMediaRemote();
  const canPlay = useMediaState("canPlay");
  const paused = useMediaState("paused");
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

  function phaseView(): ComponentProps<typeof PlayerConsole>["view"] {
    if (attempt.phase === "listening") {
      const { speed } = attempt;
      return {
        phase: "listening",
        position,
        videoUrl: exampleStory.videoUrl,
        ready,
        onRecord: () =>
          changeAndFocus({
            phase: "recording",
            start: takeStart(position.time, position.duration),
            speed,
            fallback: attempt,
          }),
        onSpeedChange: (next) => change({ phase: "listening", speed: next }),
      };
    }
    if (attempt.phase === "recording") {
      const { start, speed } = attempt;
      return {
        phase: "recording",
        timeline: <StoryProgress position={position} />,
        keys: <SimulatedRecordingStatus elapsed={(position.time - start) / speed} />,
        main: { action: "stop", label: "Aufnahme stoppen", onClick: stop },
        announcement: "Die Aufnahme läuft.",
      };
    }
    const { start, speed } = attempt.passage;
    const { elapsed, duration, playing, seek, toggle } = passageControls(attempt.passage, {
      player,
      currentTime: position.time,
      paused,
      remote,
    });
    const leave = () => {
      if (player) pauseAndSeek(player, start);
      changeAndFocus({ phase: "listening", speed });
    };
    return {
      phase: "review",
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
    };
  }

  return (
    <PlayerConsole
      view={phaseView()}
      speed={attempt.phase === "review" ? attempt.passage.speed : attempt.speed}
      settingsOpen={settingsOpen}
      onSettingsOpenChange={onSettingsOpenChange}
      mainAction={mainAction}
    />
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
