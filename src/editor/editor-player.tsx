import { t } from "@/i18n";
import { stepFrames } from "@/player/frames";
import { StoryTimeline } from "@/player/story-timeline";
import { positionAt } from "@/sections";
import { type LibraryStory, exampleId } from "@/story-library";
import { TeacherControls, TeacherPlayer } from "@/teacher/teacher-player";
import {
  type MediaPlayerInstance,
  useMediaPlayer,
  useMediaRemote,
  useMediaState,
} from "@vidstack/react";
import { StepBackIcon, StepForwardIcon } from "lucide-react";
import type { KeyboardEvent } from "react";
import { AddSection } from "./add-section";
import { VideoStatus } from "./video-status";

/** The main ones. J, L, the digits and I also work, because Vidstack brings them. */
const shortcuts = [
  { keys: "← →", label: t("editor.frames") },
  { keys: t("playback.keys.shiftArrows"), label: t("playback.seconds", { seconds: 1 }) },
  { keys: t("playback.keys.space"), label: t("playback.togglePlay") },
  { keys: "N", label: t("editor.addSection") },
  { keys: "↑ ↓", label: t("playback.changeVolume") },
  { keys: "M", label: t("playback.toggleSound") },
  { keys: "F", label: t("playback.toggleFullscreen") },
];

/** The story's video with its sections on the timeline. Its steps are single frames. */
export function EditorPlayer({
  story,
  videoUrl,
  onPlayer,
  onAnnounce,
}: {
  story: LibraryStory;
  videoUrl: string | undefined;
  onPlayer: (player: MediaPlayerInstance | null) => void;
  onAnnounce: (message: string) => void;
}) {
  return (
    <TeacherPlayer
      title={story.title}
      videoUrl={videoUrl}
      policy={{ phase: "listening", speed: 1 }}
      // The section list needs the length of the video, even if it's out of view.
      load="eager"
      onPlayer={onPlayer}
      // In a low window the video gets smaller, so everything below it stays in view.
      videoClassName="group-data-fullscreen/player:max-h-none lg:max-h-[max(100svh-25rem,16rem)]"
      videoStatus={<VideoStatus isExample={story.id === exampleId} />}
    >
      <Controls story={story} videoUrl={videoUrl} onAnnounce={onAnnounce} />
    </TeacherPlayer>
  );
}

type ControlsProps = { story: LibraryStory; videoUrl: string | undefined };

function Controls({
  story,
  videoUrl,
  onAnnounce,
}: ControlsProps & { onAnnounce: (message: string) => void }) {
  const player = useMediaPlayer();
  const remote = useMediaRemote();
  const paused = useMediaState("paused");
  const step = (frames: number) => player && stepFrames(player, frames);
  return (
    <TeacherControls
      timeline={<Timeline story={story} videoUrl={videoUrl} />}
      paused={paused}
      onTogglePlay={() => remote.togglePaused()}
      stepBack={{
        label: t("editor.previousFrame"),
        icon: StepBackIcon,
        otherKey: ",",
        onStep: () => step(-1),
        onBigStep: () => step(-25),
      }}
      stepForward={{
        label: t("editor.nextFrame"),
        icon: StepForwardIcon,
        otherKey: ".",
        onStep: () => step(1),
        onBigStep: () => step(25),
      }}
      shortcuts={shortcuts}
    >
      <AddSection story={story} onAnnounce={onAnnounce} />
    </TeacherControls>
  );
}

/** On its own, because it renders again with every new position and the buttons don't have to. */
function Timeline({ story, videoUrl }: ControlsProps) {
  const currentTime = useMediaState("currentTime");
  const duration = useMediaState("duration");
  return (
    <div onKeyDownCapture={changeVolume} onKeyUpCapture={changeVolume}>
      <StoryTimeline
        compact
        precise
        position={positionAt(story.sections, currentTime, duration)}
        videoUrl={videoUrl}
      />
    </div>
  );
}

/**
 * ↑ and ↓ change the volume everywhere else in the player. Vidstack's timeline would keep them and
 * move the video, so the player gets a copy instead. It ignores them with Ctrl, Alt or Cmd.
 */
function changeVolume(event: KeyboardEvent) {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.stopPropagation();
  const copy = new window.KeyboardEvent(event.type, event.nativeEvent);
  event.currentTarget.closest("[data-media-player]")?.dispatchEvent(copy);
  if (copy.defaultPrevented) event.preventDefault();
}
