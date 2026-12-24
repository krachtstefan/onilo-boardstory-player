import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { RecordingTimeline } from "@/player/recording-timeline";
import { StoryPlayer, StoryVideo } from "@/player/story-player";
import type { Passage } from "@/passage";
import { passageControls, usePassageBounds } from "@/player/use-passage-playback";
import { usePlayerToggles } from "@/player/use-player-toggles";
import { VolumeSlider } from "@/player/volume-slider";
import { useMediaRemote, useMediaState } from "@vidstack/react";
import {
  MaximizeIcon,
  MinimizeIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  RotateCwIcon,
  Volume2Icon,
  VolumeXIcon,
} from "lucide-react";
import type { Ref } from "react";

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
  playRef: Ref<HTMLButtonElement>;
}) {
  return (
    <StoryPlayer
      title={title}
      videoUrl={videoUrl}
      policy={{ phase: "review", passage }}
      className="overflow-hidden rounded-lg border bg-background"
    >
      <StoryVideo />
      <Controls passage={passage} levels={levels} playRef={playRef} />
    </StoryPlayer>
  );
}

function Controls({
  passage,
  levels,
  playRef,
}: {
  passage: Passage;
  levels: readonly number[];
  playRef: Ref<HTMLButtonElement>;
}) {
  const remote = useMediaRemote();
  const { silent, toggleSound, fullscreen, toggleFullscreen } = usePlayerToggles();
  const currentTime = useMediaState("currentTime");
  const paused = useMediaState("paused");
  usePassageBounds(passage);
  const { duration, elapsed, playing, seek, toggle } = passageControls(passage, {
    currentTime,
    paused,
    remote,
  });
  return (
    <section aria-label={t("playback.label")} className="border-t px-4 pt-2.5 pb-3">
      <RecordingTimeline
        compact
        label={t("playback.timeline")}
        levels={levels}
        elapsed={elapsed}
        duration={duration}
        onSeek={seek}
      />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button ref={playRef} size="compact" className="min-w-31" onClick={toggle}>
          {playing ? <PauseIcon className="fill-current" /> : <PlayIcon className="fill-current" />}
          {playing ? t("playback.pause") : t("playback.play")}
        </Button>
        <Button
          variant="outline"
          size="compact"
          aria-label={t("playback.skipBack")}
          onClick={() => seek(elapsed - 5)}
        >
          <RotateCcwIcon />
          {t("playback.skip")}
        </Button>
        <Button
          variant="outline"
          size="compact"
          aria-label={t("playback.skipForward")}
          onClick={() => seek(elapsed + 5)}
        >
          <RotateCwIcon />
          {t("playback.skip")}
        </Button>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={silent ? t("playback.unmute") : t("playback.mute")}
            onClick={toggleSound}
          >
            {silent ? <VolumeXIcon /> : <Volume2Icon />}
          </Button>
          <VolumeSlider compact className="mr-4 w-22" />
          <Button variant="outline" size="compact" onClick={toggleFullscreen}>
            {fullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
            {fullscreen ? t("playback.exitFullscreen") : t("playback.fullscreen")}
          </Button>
        </div>
      </div>
    </section>
  );
}
