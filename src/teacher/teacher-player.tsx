import { t } from "@/i18n";
import { StoryPlayer, StoryVideo } from "@/player/story-player";
import { usePlayerToggles } from "@/player/use-player-toggles";
import { VolumeSlider } from "@/player/volume-slider";
import { useMediaState } from "@vidstack/react";
import { cn } from "cn";
import {
  type LucideIcon,
  MaximizeIcon,
  MinimizeIcon,
  PauseIcon,
  PlayIcon,
  Volume2Icon,
  VolumeXIcon,
} from "lucide-react";
import type { ComponentProps, ReactNode, RefObject } from "react";
import { KeyButton } from "./key-button";
import { type Shortcut, ShortcutLegend } from "./shortcut-legend";

/** The card with a story's video on every teacher page. Its controls go inside, as `TeacherControls`. */
export function TeacherPlayer({
  videoClassName,
  videoStatus,
  children,
  ...player
}: Omit<ComponentProps<typeof StoryPlayer>, "className"> & {
  videoClassName?: string;
  /** What to say while there is no picture. */
  videoStatus?: ReactNode;
}) {
  return (
    <StoryPlayer {...player} className="rounded-lg border bg-background">
      <StoryVideo
        className={cn(
          // The card can't clip its corners, because the timeline's preview sticks out at both ends.
          "rounded-t-[calc(var(--radius-lg)-1px)] group-data-fullscreen/player:rounded-none",
          videoClassName,
        )}
      >
        {videoStatus}
      </StoryVideo>
      {children}
    </StoryPlayer>
  );
}

type Step = {
  label: string;
  icon: LucideIcon;
  onStep: () => void;
  /** A bigger step, with Shift and the arrow. */
  onBigStep: () => void;
  /** Does the same as the arrow alone. */
  otherKey?: string;
};

/**
 * Timeline and buttons below the video. Each page brings its timeline, what a step means there and
 * maybe another button next to the steps.
 */
export function TeacherControls({
  timeline,
  playRef,
  onTogglePlay,
  stepBack,
  stepForward,
  shortcuts,
  children,
}: {
  timeline: ReactNode;
  playRef?: RefObject<HTMLButtonElement | null>;
  onTogglePlay: () => void;
  stepBack: Step;
  stepForward: Step;
  /** What the legend says. */
  shortcuts: readonly Shortcut[];
  children?: ReactNode;
}) {
  const paused = useMediaState("paused");
  return (
    <section
      aria-label={t("playback.label")}
      className="@container relative border-t px-4 pt-2.5 pb-3"
    >
      {timeline}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <KeyButton
          ref={playRef}
          shortcut="Space"
          otherKey="k"
          size="compact"
          // Its icon has to do where the word would push a button out of the row.
          className="min-w-31 @max-[569px]:min-w-0 @max-[569px]:px-2.5"
          aria-label={paused ? t("playback.play") : t("playback.pause")}
          onClick={onTogglePlay}
        >
          {paused ? <PlayIcon className="fill-current" /> : <PauseIcon className="fill-current" />}
          <span className="@max-[569px]:hidden">
            {paused ? t("playback.play") : t("playback.pause")}
          </span>
        </KeyButton>
        <StepButton {...stepBack} shortcut="ArrowLeft" />
        <StepButton {...stepForward} shortcut="ArrowRight" />
        {children}
        <div className="ml-auto flex items-center gap-1">
          <ShortcutLegend shortcuts={shortcuts} />
          <SoundControls />
        </div>
      </div>
    </section>
  );
}

function StepButton({
  label,
  icon: Icon,
  onStep,
  onBigStep,
  shortcut,
  otherKey,
}: Step & { shortcut: "ArrowLeft" | "ArrowRight" }) {
  return (
    <KeyButton
      variant="outline"
      size="compact"
      // As wide as “5 Sek. zurück” and “5 Sek. vor” need, so the buttons are the same on every page.
      className={cn("gap-1.5 px-2", shortcut === "ArrowLeft" ? "min-w-34" : "min-w-28")}
      onClick={onStep}
      onShiftKey={onBigStep}
      shortcut={shortcut}
      otherKey={otherKey}
    >
      <Icon />
      {label}
    </KeyButton>
  );
}

/** Mute, volume and fullscreen. */
function SoundControls() {
  const { silent, toggleSound, fullscreen, toggleFullscreen } = usePlayerToggles();
  return (
    <>
      <KeyButton
        shortcut="M"
        variant="ghost"
        size="icon"
        aria-label={silent ? t("playback.unmute") : t("playback.mute")}
        onClick={toggleSound}
      >
        {silent ? <VolumeXIcon /> : <Volume2Icon />}
      </KeyButton>
      <VolumeSlider compact className="w-19" />
      <KeyButton
        shortcut="F"
        variant="ghost"
        size="icon"
        aria-label={fullscreen ? t("playback.exitFullscreen") : t("playback.fullscreen")}
        onClick={toggleFullscreen}
      >
        {fullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
      </KeyButton>
    </>
  );
}
