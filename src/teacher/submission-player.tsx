import { t } from "@/i18n";
import { RecordingTimeline } from "@/player/recording-timeline";
import { type Passage, elapsedAt } from "@/passage";
import { exactTime } from "@/player/exact-time";
import { passageControls, usePassageBounds } from "@/player/use-passage-playback";
import { useMediaPlayer, useMediaRemote, useMediaState } from "@vidstack/react";
import { RotateCcwIcon, RotateCwIcon } from "lucide-react";
import type { RefObject } from "react";
import { TeacherControls, TeacherPlayer } from "./teacher-player";

/** Each has a button. Vidstack's own keys are off here, because some act on the whole story. */
const shortcuts = [
  { keys: "← →", label: t("playback.seconds", { seconds: 5 }) },
  { keys: t("playback.keys.shiftArrows"), label: t("playback.seconds", { seconds: 15 }) },
  { keys: t("playback.keys.space"), label: t("playback.togglePlay") },
  { keys: "M", label: t("playback.toggleSound") },
  { keys: "F", label: t("playback.toggleFullscreen") },
];

/** Plays the passage a student read, at the speed they chose. */
export function SubmissionPlayer({
  title,
  videoUrl,
  passage,
  levels,
  playRef,
}: {
  title: string;
  videoUrl: string;
  passage: Passage;
  levels: readonly number[];
  playRef: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <TeacherPlayer title={title} videoUrl={videoUrl} policy={{ phase: "review", passage }}>
      <Controls passage={passage} levels={levels} playRef={playRef} />
    </TeacherPlayer>
  );
}

function Controls({
  passage,
  levels,
  playRef,
}: {
  passage: Passage;
  levels: readonly number[];
  playRef: RefObject<HTMLButtonElement | null>;
}) {
  const player = useMediaPlayer();
  const remote = useMediaRemote();
  const currentTime = useMediaState("currentTime");
  const paused = useMediaState("paused");
  usePassageBounds(passage);
  const { duration, elapsed, seek, toggle } = passageControls(passage, {
    player,
    currentTime,
    paused,
    remote,
  });
  // The next press can arrive before Vidstack reports the previous seek.
  function step(seconds: number) {
    if (player) seek(elapsedAt(passage, exactTime(player)) + seconds);
  }
  return (
    <TeacherControls
      timeline={
        <RecordingTimeline
          compact
          label={t("playback.timeline")}
          levels={levels}
          elapsed={elapsed}
          duration={duration}
          onSeek={seek}
        />
      }
      playRef={playRef}
      onTogglePlay={toggle}
      stepBack={{
        label: t("playback.skipBack"),
        icon: RotateCcwIcon,
        onStep: () => step(-5),
        onBigStep: () => step(-15),
      }}
      stepForward={{
        label: t("playback.skipForward"),
        icon: RotateCwIcon,
        onStep: () => step(5),
        onBigStep: () => step(15),
      }}
      shortcuts={shortcuts}
    />
  );
}
