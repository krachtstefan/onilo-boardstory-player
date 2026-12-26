import { t } from "@/i18n";
import { StoryPlayer, StoryVideo } from "@/player/story-player";
import { usePlayerToggles } from "@/player/use-player-toggles";
import { VolumeSlider } from "@/player/volume-slider";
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
 * Classes for a button and its label. In a card without room for every label, the icon has to do, so
 * all controls stay in one row. The limits are the width of that row with all its labels.
 */
const iconOnly = {
  button: "@max-[606px]:min-w-0 @max-[606px]:px-2.5",
  label: "@max-[606px]:hidden",
};
const iconOnlyBesideAction = {
  button: "@max-[786px]:min-w-0 @max-[786px]:px-2.5",
  label: "@max-[786px]:hidden",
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
  paused,
  disabled = false,
  hasPicture = true,
  children,
}: {
  timeline: ReactNode;
  playRef?: RefObject<HTMLButtonElement | null>;
  paused: boolean;
  /** While there is nothing to play. The buttons keep the focus. */
  disabled?: boolean;
  /** Without a picture there is nothing to enlarge. */
  hasPicture?: boolean;
  onTogglePlay: () => void;
  stepBack: Step;
  stepForward: Step;
  /** What the legend says. */
  shortcuts: readonly Shortcut[];
  children?: ReactNode;
}) {
  const narrow = children ? iconOnlyBesideAction : iconOnly;
  // Without another button, the steps have room for their labels. Their icons don't say “5 Sek.”.
  const narrowStep = children ? iconOnlyBesideAction : undefined;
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
          disabled={disabled}
          focusableWhenDisabled
          className={cn("min-w-31", narrow.button)}
          aria-label={paused ? t("playback.play") : t("playback.pause")}
          onClick={onTogglePlay}
        >
          {paused ? <PlayIcon className="fill-current" /> : <PauseIcon className="fill-current" />}
          <span className={narrow.label}>{paused ? t("playback.play") : t("playback.pause")}</span>
        </KeyButton>
        <StepButton {...stepBack} disabled={disabled} shortcut="ArrowLeft" narrow={narrowStep} />
        <StepButton
          {...stepForward}
          disabled={disabled}
          shortcut="ArrowRight"
          narrow={narrowStep}
        />
        {children}
        <div className="ml-auto flex items-center gap-1">
          <ShortcutLegend shortcuts={shortcuts} />
          <SoundControls hasPicture={hasPicture} />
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
  narrow,
  disabled,
}: Step & {
  shortcut: "ArrowLeft" | "ArrowRight";
  narrow: typeof iconOnly | undefined;
  disabled: boolean;
}) {
  return (
    <KeyButton
      variant="outline"
      size="compact"
      disabled={disabled}
      focusableWhenDisabled
      // As wide as “5 Sek. zurück” and “5 Sek. vor” need, so the buttons are the same on every page.
      className={cn(
        "gap-1.5 px-2",
        shortcut === "ArrowLeft" ? "min-w-34" : "min-w-28",
        narrow?.button,
      )}
      aria-label={label}
      onClick={onStep}
      onShiftKey={onBigStep}
      shortcut={shortcut}
      otherKey={otherKey}
    >
      <Icon />
      <span className={narrow?.label}>{label}</span>
    </KeyButton>
  );
}

/** Mute, volume and fullscreen. */
function SoundControls({ hasPicture }: { hasPicture: boolean }) {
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
      {/* The picture can get lost in fullscreen, and there has to be a way back. */}
      {(hasPicture || fullscreen) && (
        <KeyButton
          shortcut="F"
          variant="ghost"
          size="icon"
          aria-label={fullscreen ? t("playback.exitFullscreen") : t("playback.fullscreen")}
          onClick={toggleFullscreen}
        >
          {fullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
        </KeyButton>
      )}
    </>
  );
}
