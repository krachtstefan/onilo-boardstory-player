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
import type { Passage } from "@/passage";
import { pauseAndSeek, usePassagePlayback } from "@/player/use-passage-playback";
import { type MediaPlayerInstance, useMediaPlayer, useMediaState } from "@vidstack/react";
import { MicIcon, SendHorizontalIcon, Trash2Icon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { demoPassage, microphoneLevels, voiceLevels } from "./fixtures";

export type StudentPhase = "listening" | "recording" | "review";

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
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [passage, setPassage] = useState(demoPassage);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const listening = phase === "listening";
  const activeSpeed = listening ? speed : passage.speed;
  return (
    <PlayerFrame
      story={exampleStory}
      locked={phase === "recording"}
      playbackRate={activeSpeed}
      // The shortcuts act on the whole story, and the settings need the arrow keys themselves.
      keyDisabled={!listening || settingsOpen}
    >
      <StudentConsole
        phase={phase}
        onPhaseChange={onPhaseChange}
        onNote={onNote}
        passage={passage}
        onPassageChange={setPassage}
        speed={activeSpeed}
        onSpeedChange={listening ? setSpeed : undefined}
        onSettingsOpenChange={setSettingsOpen}
      />
    </PlayerFrame>
  );
}

function StudentConsole({
  phase,
  onPhaseChange,
  onNote,
  passage,
  onPassageChange,
  speed,
  onSpeedChange,
  onSettingsOpenChange,
}: {
  phase: StudentPhase;
  onPhaseChange: (phase: StudentPhase) => void;
  onNote: (note: string) => void;
  passage: Passage;
  onPassageChange: (passage: Passage) => void;
  speed: PlaybackSpeed;
  onSpeedChange: ((speed: PlaybackSpeed) => void) | undefined;
  onSettingsOpenChange: (open: boolean) => void;
}) {
  const player = useMediaPlayer();
  const canPlay = useMediaState("canPlay");
  const currentTime = useMediaState("currentTime");
  const console = useRef<HTMLElement>(null);
  const mainAction = useRef<HTMLButtonElement>(null);
  const review = usePassagePlayback(passage, phase === "review");
  const { start } = passage;

  useEffect(
    () => (phase === "recording" && canPlay && player ? playForTake(player, start) : undefined),
    [phase, canPlay, player, start],
  );

  const record = () => {
    onPassageChange({ ...passage, start: currentTime, speed });
    onPhaseChange("recording");
  };
  const stop = () => {
    if (currentTime <= start) {
      onPhaseChange("listening");
      return;
    }
    onPassageChange({ ...passage, end: currentTime });
    onPhaseChange("review");
  };
  /** The review keys disappear with this step, so focus moves to the action that stays. */
  const leaveReview = (next: StudentPhase) => {
    if (next === "listening" && player) pauseAndSeek(player, start);
    onPhaseChange(next);
    mainAction.current?.focus();
  };

  return (
    <section ref={console} aria-label="Steuerung">
      {phase === "review" ? (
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
            recording: <SimulatedRecordingStatus elapsed={(currentTime - start) / speed} />,
            review: (
              <PlayerKeys>
                <PlayerKey
                  tone="destructive"
                  icon={<Trash2Icon />}
                  label="Löschen"
                  onClick={() => leaveReview("listening")}
                />
                <PlayerKey
                  tone="record"
                  icon={<MicIcon className="[&_rect]:fill-current" />}
                  label="Nochmal"
                  aria-label="Nochmal vorlesen"
                  onClick={() => leaveReview("recording")}
                />
                <PlayerKey
                  tone="submit"
                  icon={
                    <SendHorizontalIcon className="fill-current [&_path:last-child]:stroke-submit" />
                  }
                  label="Abgeben"
                  onClick={() => {
                    leaveReview("listening");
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
            {...{
              listening: {
                action: "record" as const,
                label: "Vorlesen und aufnehmen",
                onClick: record,
              },
              recording: { action: "stop" as const, label: "Aufnahme stoppen", onClick: stop },
              review: {
                action: review.playing ? ("pause" as const) : ("play" as const),
                label: review.playing ? "Pause" : "Aufnahme anhören",
                onClick: review.toggle,
              },
            }[phase]}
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

/**
 * Runs the story silently from the start of a take and restores the sound afterwards. The locked
 * player cancels requests, so this talks to the player itself.
 */
function playForTake(player: MediaPlayerInstance, start: number) {
  const wasMuted = player.muted;
  player.currentTime = start;
  player.muted = true;
  void player.play();
  return () => {
    void player.pause();
    player.muted = wasMuted;
  };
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
