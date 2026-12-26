import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { t } from "@/i18n";
import { elapsedAt, passageDuration } from "@/passage";
import { exactTime } from "@/player/exact-time";
import { RecordingTimeline } from "@/player/recording-timeline";
import { passageControls, usePassageBounds } from "@/player/use-passage-playback";
import { usePlayAlong, useVoiceSound } from "@/player/use-voice";
import { VoiceSoundContext } from "@/player/voice-sound";
import type { StoredSubmission } from "@/submission-store";
import { useMediaUrl } from "@/use-media-url";
import { useStoryVideo } from "@/use-story-video";
import { useMediaPlayer, useMediaRemote, useMediaState } from "@vidstack/react";
import { RotateCcwIcon, RotateCwIcon } from "lucide-react";
import { type ReactNode, type RefObject, useEffect, useEffectEvent } from "react";
import { TeacherControls, TeacherPlayer } from "./teacher-player";
import type { RecordedVoice } from "./use-recorded-voice";
import { useVoiceAlone } from "./use-voice-alone";

/** Each has a button. Vidstack's own keys are off here, because some act on the whole story. */
const shortcuts = [
  { keys: "← →", label: t("playback.seconds", { seconds: 5 }) },
  { keys: t("playback.keys.shiftArrows"), label: t("playback.seconds", { seconds: 15 }) },
  { keys: t("playback.keys.space"), label: t("playback.togglePlay") },
  { keys: "M", label: t("playback.toggleSound") },
];
const pictureShortcuts = [...shortcuts, { keys: "F", label: t("playback.toggleFullscreen") }];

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
  const videoMissing = video.status === "missing";
  return (
    <TeacherPlayer
      title={submission.storyTitle}
      videoUrl={videoUrl}
      policy={{ phase: "review", passage: submission }}
      sound={{ muted: true }}
      playBlocked={!active || voice.status !== "ready"}
      videoStatus={
        <PictureStatus
          voice={voice}
          videoMissing={videoMissing}
          onRetry={() => {
            voice.retry();
            // The button goes away once the voice is there.
            playRef.current?.focus();
          }}
        />
      }
    >
      <Controls {...props} videoMissing={videoMissing} />
    </TeacherPlayer>
  );
}

/** Whether the player around it can't show the video, and whether it could play. */
function usePicture(videoMissing: boolean) {
  const hasError = useMediaState("error") !== null;
  const canPlay = useMediaState("canPlay");
  const isUnavailable = videoMissing || hasError;
  return { isUnavailable, isReady: canPlay && !isUnavailable };
}

/** What stands in the place of the picture. */
function PictureStatus({
  voice,
  videoMissing,
  onRetry,
}: {
  voice: RecordedVoice;
  videoMissing: boolean;
  onRetry: () => void;
}) {
  const picture = usePicture(videoMissing);
  if (voice.status === "failed") {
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
  if (picture.isReady) return null;
  return (
    <Cover>
      <output>
        {picture.isUnavailable ? (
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

function Controls({
  submission,
  voice,
  active,
  playRef,
  videoMissing,
}: PlayerProps & { videoMissing: boolean }) {
  const player = useMediaPlayer();
  const remote = useMediaRemote();
  const currentTime = useMediaState("currentTime");
  const paused = useMediaState("paused");
  const picture = usePicture(videoMissing);
  const duration = passageDuration(submission);
  usePassageBounds(submission);
  const { unlock } = usePlayAlong(voice.element, picture.isReady ? submission : undefined);
  const sound = useVoiceSound(voice.element, submission.id, 1);
  const alone = useVoiceAlone(picture.isUnavailable ? voice.element : undefined, duration);
  const together = passageControls(submission, { player, currentTime, paused, remote });
  const playback = picture.isUnavailable
    ? alone
    : {
        ...together,
        paused,
        // The next press can arrive before Vidstack reports the previous seek.
        step: (seconds: number) => {
          if (player) together.seek(elapsedAt(submission, exactTime(player)) + seconds);
        },
        toggle: () => {
          unlock();
          together.toggle();
        },
      };

  const stop = useEffectEvent(() => {
    void player?.pause();
    voice.element?.pause();
  });
  // Without a voice there is nothing to listen to either.
  const isStopped = !active || voice.status === "failed";
  useEffect(() => {
    if (isStopped) stop();
  }, [isStopped]);

  const disabled = voice.status !== "ready" || !(picture.isReady || picture.isUnavailable);
  return (
    <VoiceSoundContext value={sound}>
      <TeacherControls
        timeline={
          <RecordingTimeline
            compact
            disabled={disabled}
            label={t("playback.timeline")}
            levels={submission.levels}
            elapsed={playback.elapsed}
            duration={duration}
            onSeek={playback.seek}
          />
        }
        playRef={playRef}
        paused={playback.paused}
        disabled={disabled}
        hasPicture={!picture.isUnavailable}
        onTogglePlay={playback.toggle}
        stepBack={{
          label: t("playback.skipBack"),
          icon: RotateCcwIcon,
          onStep: () => playback.step(-5),
          onBigStep: () => playback.step(-15),
        }}
        stepForward={{
          label: t("playback.skipForward"),
          icon: RotateCwIcon,
          onStep: () => playback.step(5),
          onBigStep: () => playback.step(15),
        }}
        shortcuts={picture.isUnavailable ? shortcuts : pictureShortcuts}
      />
    </VoiceSoundContext>
  );
}
