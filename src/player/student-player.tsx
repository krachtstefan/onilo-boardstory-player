import { ConfirmDialog } from "@/components/confirm-dialog";
import { Toaster, createToastManager } from "@/components/ui/toast";
import { t } from "@/i18n";
import { passageLabel } from "@/passage-label";
import type { Section } from "@/sections";
import { saveSubmission } from "@/submission-store";
import { useMediaUrl } from "@/use-media-url";
import {
  type MediaPlayerInstance,
  useMediaPlayer,
  useMediaRemote,
  useMediaState,
} from "@vidstack/react";
import { useRef, useState, useSyncExternalStore } from "react";
import { type PlaybackSpeed } from "@/playback-speed";
import { type Attempt, type Take, isStartProblem, takeNotices, takeOf } from "./attempt";
import { HeadphoneHint, useHeadphoneHint } from "./headphone-hint";
import { listeningControls } from "./listening-controls";
import type { MicrophoneMeter } from "./microphone-meter";
import { type ConsoleControls, PlayerConsole } from "./player-console";
import { PlayerFrame, type PlayerView } from "./player-frame";
import type { PlaybackPolicy } from "./playback-policy";
import { RecordingStatus } from "./recording-status";
import { RecordingTimeline } from "./recording-timeline";
import { ReviewKeys } from "./review-keys";
import { StoryProgress } from "./story-timeline";
import { type Student, lastStudent, rememberStudent } from "./student-memory";
import { SubmitDialog } from "./submit-dialog";
import { type Leaving, useLeaving } from "./use-leaving";
import { useListeningSettings } from "./use-listening-settings";
import { passageControls, usePassageBounds } from "./use-passage-playback";
import { type Recording, useRecording } from "./use-recording";
import { useVoice } from "./use-voice";
import { VoiceSoundContext } from "./voice-sound";

type StudentStory = {
  id: string;
  title: string;
  video: string | Blob;
  sections: readonly Section[];
};

/** Listening, recording, reviewing and submitting around one player. */
export function StudentPlayer({ story }: { story: StudentStory }) {
  const { title, video, sections } = story;
  const videoUrl = useMediaUrl(video);
  const [player, setPlayer] = useState<MediaPlayerInstance | null>(null);
  const recording = useRecording(player);
  const { attempt } = recording;
  const leaving = useLeaving(recording);
  const { speed, setSpeed, sound } = useListeningSettings();
  const takeSound = useTakeSound(sound.volume);
  const policy = policyOf(attempt, speed);
  const sounds = {
    listening: sound,
    recording: takeSound.sound,
    // The voice has its own sound.
    review: { muted: true },
  };
  return (
    <PlayerFrame
      story={{ title, videoUrl, sections }}
      policy={policy}
      sound={sounds[policy.phase]}
      onPlayer={setPlayer}
    >
      {(view) => (
        <StudentConsole
          view={view}
          story={story}
          recording={{
            ...recording,
            start: () => {
              takeSound.reset();
              recording.start(speed);
            },
            retry: () => {
              takeSound.reset();
              recording.retry();
            },
          }}
          leaving={leaving}
          speed={policy.phase === "review" ? policy.passage.speed : policy.speed}
          onSpeedChange={setSpeed}
          initialVolume={sound.volume}
        />
      )}
    </PlayerFrame>
  );
}

function policyOf(attempt: Attempt, speed: PlaybackSpeed): PlaybackPolicy {
  if (attempt.phase === "idle") return { phase: "listening", speed };
  if (attempt.phase === "reviewing" || attempt.phase === "saving") {
    return { phase: "review", passage: attempt.take.passage };
  }
  return { phase: "recording", speed: attempt.speed };
}

/** The story's sound during a take. It starts off, and the listening settings never hear of it. */
function useTakeSound(listeningVolume: number) {
  const [sound, setSound] = useState({ volume: listeningVolume, muted: true });
  return {
    reset: () => setSound({ volume: listeningVolume, muted: true }),
    sound: {
      ...sound,
      onMediaMuteRequest: () => setSound((current) => ({ ...current, muted: true })),
      onMediaUnmuteRequest: () => setSound((current) => ({ ...current, muted: false })),
      onVolumeChange: ({ volume, muted }: { volume: number; muted: boolean }) =>
        setSound({ volume, muted }),
    },
  };
}

function StudentConsole({
  view,
  story,
  recording,
  leaving,
  speed,
  onSpeedChange,
  initialVolume,
}: {
  view: PlayerView;
  story: StudentStory;
  recording: Omit<Recording, "start"> & { start: () => void };
  leaving: Leaving;
  speed: PlaybackSpeed;
  onSpeedChange: (speed: PlaybackSpeed) => void;
  initialVolume: number;
}) {
  const { position } = view;
  const { attempt, announcement, send, meter, start, retry, stop } = recording;
  const player = useMediaPlayer();
  const remote = useMediaRemote();
  const paused = useMediaState("paused");
  const mainAction = useRef<HTMLButtonElement>(null);
  const deleteKey = useRef<HTMLButtonElement>(null);
  const submitKey = useRef<HTMLButtonElement>(null);
  const [dialog, setDialog] = useState<"delete" | "submit" | null>(null);
  // The question before leaving replaces an open dialog, which stays closed if the child stays.
  if (leaving.asks && dialog) setDialog(null);
  const [known, setKnown] = useState<Student | null>(null);
  const [toast] = useState(createToastManager);
  const take = takeOf(attempt);
  usePassageBounds(take?.passage ?? null);
  const voice = useVoice(take, initialVolume);
  const showsHint = useHeadphoneHint(
    attempt.phase === "recording" ? attempt.id : null,
    view.settingsOpen,
  );

  /** The keys of a phase go away with it, and Safari doesn't focus a clicked button. */
  function focusMainAction() {
    mainAction.current?.focus();
  }

  async function submit({ passage, ...submitted }: Take, student: Student) {
    send({ type: "submit" });
    try {
      await saveSubmission({
        id: submitted.id,
        storyId: story.id,
        storyTitle: story.title,
        video: story.video,
        ...student,
        ...passage,
        passageLabel: passageLabel(passage, {
          sections: story.sections,
          duration: submitted.storyDuration,
        }),
        levels: submitted.levels,
        audio: submitted.audio,
      });
    } catch {
      send({ type: "notSaved" });
      return;
    }
    rememberStudent(student);
    setDialog(null);
    send({ type: "saved" });
    toast.add({ id: submitted.id, title: t("submission.done") });
  }

  function phaseControls(): ConsoleControls {
    if (attempt.phase === "idle" || attempt.phase === "requesting") {
      const isIdle = attempt.phase === "idle";
      const { main, ...controls } = listeningControls(isIdle ? view : { ...view, ready: false });
      if (!isIdle) {
        return {
          ...controls,
          main: {
            action: attempt.step === "explaining" ? "cancel" : "wait",
            count: attempt.countdown,
            label: t("player.cancel"),
            onClick: () => {
              send({ type: "cancel" });
              focusMainAction();
            },
          },
        };
      }
      return {
        ...controls,
        main: {
          ...main,
          onClick: () => {
            start();
            focusMainAction();
          },
        },
        onSpeedChange,
      };
    }
    if (attempt.phase === "recording" || attempt.phase === "finalizing") {
      const { start: from, speed: pace, phase, silent } = attempt;
      return {
        timeline: <StoryProgress position={position} />,
        keys: (
          <LiveStatus
            meter={meter}
            elapsed={Math.max(0, position.time - from) / pace}
            silent={silent}
          />
        ),
        main: {
          action: "stop",
          label: t("player.stop"),
          onClick: stop,
          disabled: phase === "finalizing",
        },
        soundHint: <HeadphoneHint visible={showsHint} />,
      };
    }
    const { passage, levels } = attempt.take;
    const { elapsed, duration, playing, seek, toggle } = passageControls(passage, {
      player,
      currentTime: position.time,
      paused,
      remote,
    });
    return {
      timeline: (
        <RecordingTimeline
          label={t("player.takeTimeline")}
          levels={levels}
          elapsed={elapsed}
          duration={duration}
          onSeek={seek}
        />
      ),
      keys: (
        <ReviewKeys
          onDelete={() => setDialog("delete")}
          onRetry={() => {
            retry();
            focusMainAction();
          }}
          onSubmit={() => {
            remote.pause();
            setKnown(lastStudent());
            setDialog("submit");
          }}
          deleteKey={deleteKey}
          submitKey={submitKey}
        />
      ),
      main: {
        action: playing ? "pause" : "play",
        label: playing ? t("player.pause") : t("player.listen"),
        disabled: !view.ready,
        onClick: () => {
          voice.unlock();
          dismiss();
          toggle();
        },
      },
    };
  }

  const dismiss = () => send({ type: "dismiss" });

  /** What the callout at the round button says. A failed save belongs to the submit dialog. */
  function callout(): ConsoleControls["callout"] {
    if (attempt.phase === "requesting" && attempt.step === "explaining") {
      return {
        title: t("player.askTitle"),
        text: t("player.askText"),
        action: {
          label: t("player.askNext"),
          onClick: () => {
            send({ type: "allowed" });
            focusMainAction();
          },
        },
        onClose: () => send({ type: "cancel" }),
      };
    }
    if (attempt.phase !== "idle" && attempt.phase !== "reviewing") return undefined;
    const problem = attempt.notices.find(isStartProblem);
    if (problem) {
      return {
        title: t(`player.problem.${problem}.title`),
        text: t(`player.problem.${problem}.text`),
        action: {
          label: t("player.tryAgain"),
          onClick: () => {
            if (attempt.phase === "idle") start();
            else retry();
            focusMainAction();
          },
        },
        onClose: dismiss,
      };
    }
    const text = takeNotices(attempt).join(" ");
    return text ? { text, onClose: dismiss } : undefined;
  }

  return (
    <VoiceSoundContext value={take ? voice.sound : null}>
      <div className="relative">
        <PlayerConsole
          controls={{ ...phaseControls(), callout: callout(), announcement }}
          speed={speed}
          onSettingsOpenChange={view.onSettingsOpenChange}
          mainAction={mainAction}
        />
        {/* Over the lower edge of the picture, near the button the child has just pressed. */}
        <Toaster
          large
          manager={toast}
          label={t("submission.notifications")}
          className="absolute bottom-full left-1/2 z-50 mb-6 w-max -translate-x-1/2"
        />
      </div>
      <SubmitDialog
        container={player?.el}
        finalFocus={() => submitKey.current ?? mainAction.current}
        known={known}
        open={dialog === "submit" && take !== null}
        onClose={() => {
          setDialog(null);
          dismiss();
        }}
        saving={attempt.phase === "saving"}
        failed={attempt.phase === "reviewing" && attempt.notices.includes("notSaved")}
        onSubmit={(student) => take && void submit(take, student)}
      />
      <ConfirmDialog
        raised
        container={player?.el}
        finalFocus={() => deleteKey.current ?? mainAction.current}
        open={dialog === "delete" && take !== null}
        onCancel={() => setDialog(null)}
        title={t("player.deleteQuestion")}
        description={t("player.deleteWarning")}
        action={t("player.delete")}
        onConfirm={() => {
          setDialog(null);
          send({ type: "discard" });
        }}
      />
      <ConfirmDialog
        raised
        container={player?.el}
        finalFocus={() => submitKey.current ?? mainAction.current}
        open={leaving.asks}
        onCancel={leaving.stay}
        title={t("player.leaveQuestion")}
        description={t("player.leaveWarning")}
        action={t("player.leave")}
        cancel={t("player.stay")}
        onConfirm={leaving.leave}
      />
    </VoiceSoundContext>
  );
}

function LiveStatus({
  meter,
  ...status
}: { meter: MicrophoneMeter } & Pick<Parameters<typeof RecordingStatus>[0], "elapsed" | "silent">) {
  const levels = useSyncExternalStore(meter.subscribe, meter.read);
  return <RecordingStatus levels={levels} {...status} />;
}
