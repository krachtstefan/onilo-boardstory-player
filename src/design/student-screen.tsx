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
import { useMediaPlayer, useMediaState } from "@vidstack/react";
import { MicIcon, SendHorizontalIcon, Trash2Icon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { microphoneLevels, voiceLevels } from "./fixtures";
import { type Attempt, useAttempt, useRecording } from "./use-attempt";

type StudentPhase = Attempt["phase"];

const announcements: Record<StudentPhase, string> = {
  listening: "",
  recording: "Die Aufnahme läuft.",
  review: "Die Aufnahme ist fertig. Du kannst sie jetzt anhören.",
};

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
  const listening = attempt.phase === "listening";
  const activeSpeed = attempt.phase === "review" ? attempt.passage.speed : attempt.speed;
  return (
    <PlayerFrame
      story={exampleStory}
      locked={attempt.phase === "recording"}
      playbackRate={activeSpeed}
      // The shortcuts act on the whole story, and the settings need the arrow keys themselves.
      keyDisabled={!listening || settingsOpen}
    >
      <StudentConsole
        attempt={attempt}
        change={change}
        onNote={onNote}
        speed={activeSpeed}
        onSpeedChange={listening ? (speed) => change({ phase: "listening", speed }) : undefined}
        onSettingsOpenChange={setSettingsOpen}
      />
    </PlayerFrame>
  );
}

function StudentConsole({
  attempt,
  change,
  onNote,
  speed,
  onSpeedChange,
  onSettingsOpenChange,
}: {
  attempt: Attempt;
  change: (attempt: Attempt) => void;
  onNote: (note: string) => void;
  speed: PlaybackSpeed;
  onSpeedChange: ((speed: PlaybackSpeed) => void) | undefined;
  onSettingsOpenChange: (open: boolean) => void;
}) {
  const player = useMediaPlayer();
  const canPlay = useMediaState("canPlay");
  const currentTime = useMediaState("currentTime");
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

  const record = () => {
    if (phase === "recording") return;
    const start = phase === "review" ? attempt.passage.start : currentTime;
    change({ phase: "recording", start, speed, fallback: attempt });
    mainAction.current?.focus();
  };
  /** The review keys disappear with this step, so focus moves to the action that stays. */
  const leaveReview = () => {
    if (phase === "review" && player) pauseAndSeek(player, attempt.passage.start);
    change({ phase: "listening", speed });
    mainAction.current?.focus();
  };

  return (
    <section ref={console} aria-label="Steuerung">
      {review ? (
        <RecordingTimeline
          label="Zeitleiste deiner Aufnahme"
          levels={voiceLevels.slice(0, 58)}
          elapsed={review.elapsed}
          duration={review.duration}
          onSeek={review.seek}
        />
      ) : (
        <StoryTimeline story={exampleStory} readOnly={phase === "recording"} />
      )}
      <PlayerControls
        start={
          {
            listening: <TransportKeys sections={exampleStory.sections} />,
            recording: phase === "recording" && (
              <SimulatedRecordingStatus elapsed={(currentTime - attempt.start) / speed} />
            ),
            review: (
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
                  onClick={record}
                />
                <PlayerKey
                  tone="submit"
                  icon={
                    <SendHorizontalIcon className="fill-current [&_path:last-child]:stroke-submit" />
                  }
                  label="Abgeben"
                  onClick={() => {
                    leaveReview();
                    onNote("Hier wäre die Aufnahme abgegeben. Das Speichern folgt mit #7.");
                  }}
                />
              </PlayerKeys>
            ),
          }[phase]
        }
        main={
          <MainAction
            ref={mainAction}
            {...(review
              ? {
                  action: review.playing ? ("pause" as const) : ("play" as const),
                  label: review.playing ? "Pause" : "Aufnahme anhören",
                  onClick: review.toggle,
                }
              : phase === "recording"
                ? { action: "stop" as const, label: "Aufnahme stoppen", onClick: stop }
                : {
                    action: "record" as const,
                    label: "Vorlesen und aufnehmen",
                    onClick: record,
                  })}
          />
        }
        end={
          <SoundKeys
            speed={speed}
            onSpeedChange={onSpeedChange}
            onOpenChange={onSettingsOpenChange}
            container={console}
          />
        }
      />
      <output className="sr-only">{announcements[phase]}</output>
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
