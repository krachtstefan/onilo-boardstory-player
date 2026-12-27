import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { t } from "@/i18n";
import { passageDuration } from "@/passage";
import { RecordingTimeline } from "@/player/recording-timeline";
import { useVoiceSound } from "@/player/use-voice";
import { VoiceSoundContext } from "@/player/voice-sound";
import type { StoredSubmission } from "@/submission-store";
import { useMediaUrl } from "@/use-media-url";
import { useStoryVideo } from "@/use-story-video";
import { type MediaPlayerInstance, useMediaState } from "@vidstack/react";
import { RotateCcwIcon, RotateCwIcon } from "lucide-react";
import { type ReactNode, type RefObject, useEffect, useEffectEvent, useState } from "react";
import { TeacherControls, TeacherPlayer } from "./teacher-player";
import type { RecordedVoice } from "./use-recorded-voice";
import { useVideoAndVoice } from "./use-video-and-voice";
import { useVoiceAlone } from "./use-voice-alone";

/** Each has a button. Vidstack's own keys are off here, because some act on the whole story. */
const shortcuts = [
  { keys: "← →", label: t("playback.seconds", { seconds: 5 }) },
  { keys: t("playback.keys.shiftArrows"), label: t("playback.seconds", { seconds: 15 }) },
  { keys: t("playback.keys.space"), label: t("playback.togglePlay") },
  { keys: "M", label: t("playback.toggleSound") },
];
const pictureShortcuts = [...shortcuts, { keys: "F", label: t("playback.toggleFullscreen") }];

type Picture = "loading" | "ready" | "missing";

/** What a teacher can listen to. The picture still matters while nothing can play. */
type Mode =
  | { kind: "loading"; picture: Picture }
  | { kind: "videoAndVoice"; picture: "ready" }
  | { kind: "voiceAlone"; picture: "missing" }
  /** Without a voice there is nothing to listen to, with or without a picture. */
  | { kind: "unavailable"; picture: Picture };

function modeOf(voice: RecordedVoice["status"], picture: Picture): Mode {
  if (voice === "failed") return { kind: "unavailable", picture };
  if (voice === "loading" || picture === "loading") return { kind: "loading", picture };
  return picture === "ready" ? { kind: "videoAndVoice", picture } : { kind: "voiceAlone", picture };
}

const isPlayable = ({ kind }: Mode) => kind === "videoAndVoice" || kind === "voiceAlone";

type PlayerProps = {
  submission: StoredSubmission;
  voice: RecordedVoice;
  /** Playback stops when the dialog closes, although it stays visible for a moment. */
  active: boolean;
  playRef: RefObject<HTMLButtonElement | null>;
};

/**
 * Plays the passage a student read at the speed they chose, with their voice instead of the
 * story's sound. If the video can't be loaded, the voice plays alone.
 */
export function SubmissionPlayer(props: PlayerProps) {
  const { submission, voice, active, playRef } = props;
  const video = useStoryVideo(submission.storyId);
  const videoUrl = useMediaUrl(video.status === "ready" ? video.source : undefined);
  const [player, setPlayer] = useState<MediaPlayerInstance | null>(null);
  const canPlay = useMediaState("canPlay", { current: player });
  const hasError = useMediaState("error", { current: player }) !== null;
  const isMissing = video.status === "missing" || hasError;
  const mode = modeOf(voice.status, isMissing ? "missing" : canPlay ? "ready" : "loading");
  return (
    <TeacherPlayer
      title={submission.storyTitle}
      videoUrl={videoUrl}
      policy={{ phase: "review", passage: submission }}
      sound={{ muted: true }}
      onPlayer={setPlayer}
      playBlocked={!active || !isPlayable(mode)}
      videoStatus={
        <PictureStatus
          mode={mode}
          onRetry={() => {
            voice.retry();
            // The button goes away once the voice is there.
            playRef.current?.focus();
          }}
        />
      }
    >
      <Controls {...props} mode={mode} />
    </TeacherPlayer>
  );
}

/** What stands in the place of the picture. */
function PictureStatus({ mode, onRetry }: { mode: Mode; onRetry: () => void }) {
  if (mode.kind === "unavailable") {
    return (
      <Cover>
        <FieldError className="mt-0">{t("playback.voiceNotLoaded")}</FieldError>
        <Button variant="outline" onClick={onRetry}>
          <RotateCcwIcon />
          {t("playback.tryAgain")}
        </Button>
      </Cover>
    );
  }
  if (mode.picture === "ready") return null;
  return (
    <Cover>
      <output>
        {mode.picture === "missing" ? (
          <>
            <span className="block type-section-title">{t("playback.videoUnavailable")}</span>{" "}
            <span className="mt-1 block">{t("playback.voiceOnly")}</span>
          </>
        ) : (
          <span className="type-action text-muted-foreground">{t("playback.videoLoading")}</span>
        )}
      </output>
    </Cover>
  );
}

function Cover({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 grid place-content-center justify-items-center gap-4 bg-accent-strong px-4 text-center">
      {children}
    </div>
  );
}

function Controls({ submission, voice, active, playRef, mode }: PlayerProps & { mode: Mode }) {
  const duration = passageDuration(submission);
  const hasPicture = mode.picture !== "missing";
  const videoAndVoice = useVideoAndVoice(hasPicture ? voice.element : undefined, submission);
  const voiceAlone = useVoiceAlone(hasPicture ? undefined : voice.element, duration);
  const transport = hasPicture ? videoAndVoice : voiceAlone;
  const sound = useVoiceSound(voice.element, submission.id, 1);

  const stop = useEffectEvent(() => transport.stop());
  const isStopped = !active || mode.kind === "unavailable";
  useEffect(() => {
    if (isStopped) stop();
  }, [isStopped]);

  const disabled = !isPlayable(mode);
  return (
    <VoiceSoundContext value={sound}>
      <TeacherControls
        timeline={
          <RecordingTimeline
            compact
            disabled={disabled}
            label={t("playback.timeline")}
            levels={submission.levels}
            elapsed={transport.elapsed}
            duration={duration}
            onSeek={transport.seek}
          />
        }
        playRef={playRef}
        paused={transport.paused}
        disabled={disabled}
        hasPicture={hasPicture}
        onTogglePlay={transport.toggle}
        stepBack={{
          label: t("playback.skipBack"),
          icon: RotateCcwIcon,
          onStep: () => transport.step(-5),
          onBigStep: () => transport.step(-15),
        }}
        stepForward={{
          label: t("playback.skipForward"),
          icon: RotateCwIcon,
          onStep: () => transport.step(5),
          onBigStep: () => transport.step(15),
        }}
        shortcuts={hasPicture ? pictureShortcuts : shortcuts}
      />
    </VoiceSoundContext>
  );
}
