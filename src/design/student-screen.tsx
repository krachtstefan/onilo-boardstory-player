import { exampleStory } from "@/example-story";
import { MainAction } from "@/player/main-action";
import type { PlaybackSpeed } from "@/player/playback-speed";
import { PlayerControls, PlayerFrame } from "@/player/player-frame";
import { PlayerKey, PlayerKeys } from "@/player/player-key";
import { RecordingStatus } from "@/player/recording-status";
import { RecordingTimeline } from "@/player/recording-timeline";
import { SoundKeys } from "@/player/sound-keys";
import { StoryTimeline } from "@/player/story-timeline";
import { TransportKeys } from "@/player/transport-keys";
import { pauseAndSeek, usePassagePlayback } from "@/player/use-passage-playback";
import type { StoryPosition } from "@/sections";
import { useMediaPlayer, useMediaState } from "@vidstack/react";
import { MicIcon, SendHorizontalIcon, Trash2Icon } from "lucide-react";
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from "react";
import { microphoneLevels, voiceLevels } from "./fixtures";
import { type Attempt, useAttempt, useRecording } from "./use-attempt";

type StudentPhase = Attempt["phase"];

/**
 * Listening, recording and review around one mounted player. Playback is real. The microphone is
 * simulated, so review plays the story's own narration where the child's voice belongs.
 */
export function StudentScreen({
  phase,
  onPhaseChange,
  onNote,
}: {
  phase: StudentPhase;
  onPhaseChange: (phase: StudentPhase) => void;
  /** Explains a step that later tickets make real. */
  onNote: (note: string) => void;
}) {
  const { attempt, change } = useAttempt(phase, onPhaseChange);
  const [settingsOpen, setSettingsOpen] = useState(false);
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
  const canPlay = useMediaState("canPlay");
  const currentTime = position.time;
  const console = useRef<HTMLElement>(null);
  const mainAction = useRef<HTMLButtonElement>(null);
  const { phase } = attempt;
  const review = usePassagePlayback(phase === "review" ? attempt.passage : null);
  const stop = useRecording(
    canPlay ? player : null,
    phase === "recording" ? attempt : null,
    change,
    onNote,
  );

  function record(start: number, fallback: Exclude<Attempt, { phase: "recording" }>) {
    const speed = fallback.phase === "review" ? fallback.passage.speed : fallback.speed;
    change({ phase: "recording", start, speed, fallback });
    mainAction.current?.focus();
  }

  function controls(): {
    timeline: ReactNode;
    keys: ReactNode;
    main: ComponentProps<typeof MainAction>;
    announcement: string;
    speed: PlaybackSpeed;
    onSpeedChange?: (speed: PlaybackSpeed) => void;
  } {
    if (attempt.phase === "listening") {
      return {
        timeline: <StoryTimeline position={position} videoUrl={exampleStory.videoUrl} />,
        keys: <TransportKeys position={position} />,
        main: {
          action: "record",
          label: "Vorlesen und aufnehmen",
          onClick: () => record(currentTime, attempt),
        },
        announcement: "",
        speed: attempt.speed,
        onSpeedChange: (speed) => change({ phase: "listening", speed }),
      };
    }
    if (attempt.phase === "recording") {
      return {
        timeline: <StoryTimeline position={position} videoUrl={exampleStory.videoUrl} readOnly />,
        keys: <SimulatedRecordingStatus elapsed={(currentTime - attempt.start) / attempt.speed} />,
        main: { action: "stop", label: "Aufnahme stoppen", onClick: stop },
        announcement: "Die Aufnahme läuft.",
        speed: attempt.speed,
      };
    }
    if (!review) throw new Error("Missing playback controls for the recorded passage.");
    const { start, speed } = attempt.passage;
    function leaveReview() {
      if (player) pauseAndSeek(player, start);
      change({ phase: "listening", speed });
      mainAction.current?.focus();
    }
    return {
      timeline: (
        <RecordingTimeline
          label="Zeitleiste deiner Aufnahme"
          levels={voiceLevels.slice(0, 58)}
          elapsed={review.elapsed}
          duration={review.duration}
          onSeek={review.seek}
        />
      ),
      keys: (
        <PlayerKeys>
          <PlayerKey
            tone="destructive"
            icon={<Trash2Icon />}
            label="Löschen"
            onClick={leaveReview}
          />
          <PlayerKey
            tone="record"
            icon={<MicIcon className="[&_rect]:fill-current" />}
            label="Nochmal"
            aria-label="Nochmal vorlesen"
            onClick={() => record(start, attempt)}
          />
          <PlayerKey
            tone="submit"
            icon={<SendHorizontalIcon className="fill-current [&_path:last-child]:stroke-submit" />}
            label="Abgeben"
            onClick={() => {
              leaveReview();
              onNote("Hier wäre die Aufnahme abgegeben. Das Speichern folgt mit #7.");
            }}
          />
        </PlayerKeys>
      ),
      main: {
        action: review.playing ? "pause" : "play",
        label: review.playing ? "Pause" : "Aufnahme anhören",
        onClick: review.toggle,
      },
      announcement: "Die Aufnahme ist fertig. Du kannst sie jetzt anhören.",
      speed,
    };
  }

  const view = controls();
  return (
    <section ref={console} aria-label="Steuerung">
      {view.timeline}
      <PlayerControls
        start={view.keys}
        main={<MainAction ref={mainAction} {...view.main} />}
        end={
          <SoundKeys
            speed={view.speed}
            onSpeedChange={view.onSpeedChange}
            onOpenChange={onSettingsOpenChange}
            container={console}
          />
        }
      />
      <output className="sr-only">{view.announcement}</output>
    </section>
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
