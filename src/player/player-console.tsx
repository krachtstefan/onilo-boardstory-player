import { t } from "@/i18n";
import type { PlaybackSpeed } from "@/playback-speed";
import type { StoryPosition } from "@/sections";
import { cn } from "cn";
import { type ComponentProps, type ReactNode, type Ref, useRef } from "react";
import { MainAction } from "./main-action";
import { SoundKeys } from "./sound-keys";
import { StoryTimeline } from "./story-timeline";
import { TransportKeys } from "./transport-keys";

type ConsoleView =
  | {
      phase: "listening";
      position: StoryPosition;
      videoUrl: string | undefined;
      ready: boolean;
      focusPlay?: boolean;
      onRecord: () => void;
      onSpeedChange: (speed: PlaybackSpeed) => void;
    }
  | {
      phase: "recording" | "review";
      timeline: ReactNode;
      keys: ReactNode;
      main: Omit<ComponentProps<typeof MainAction>, "ref">;
      announcement: string;
    };

/** The student console stays mounted as the controls change with each phase. */
export function PlayerConsole({
  view,
  speed,
  settingsOpen,
  onSettingsOpenChange,
  mainAction = null,
}: {
  view: ConsoleView;
  speed: PlaybackSpeed;
  settingsOpen: boolean;
  onSettingsOpenChange: (open: boolean) => void;
  mainAction?: Ref<HTMLButtonElement>;
}) {
  const section = useRef<HTMLElement>(null);
  const shortcuts = !settingsOpen;
  const listening = view.phase === "listening";
  const action = listening
    ? {
        action: "record" as const,
        label: t("player.record"),
        disabled: !view.ready,
        onClick: view.onRecord,
      }
    : view.main;
  return (
    <section
      ref={section}
      aria-label={t("player.controls")}
      className={listening ? "@container/listening" : undefined}
    >
      {listening ? (
        <StoryTimeline
          position={view.position}
          videoUrl={view.videoUrl}
          disabled={!view.ready}
          sectionShortcuts={shortcuts}
        />
      ) : (
        view.timeline
      )}
      <div
        className={cn(
          "mt-1 grid grid-cols-[1fr_auto_1fr] items-end",
          !listening && "@max-[745px]:grid-cols-[1fr_auto] @max-[745px]:gap-y-4",
        )}
      >
        <div className="justify-self-start">
          {listening ? (
            <TransportKeys
              position={view.position}
              disabled={!view.ready}
              shortcuts={shortcuts}
              focusPlay={view.focusPlay ?? false}
            />
          ) : (
            view.keys
          )}
        </div>
        <div
          className={
            listening
              ? undefined
              : "@max-[745px]:order-first @max-[745px]:col-span-2 @max-[745px]:justify-self-center"
          }
        >
          <MainAction ref={mainAction} {...action} />
        </div>
        <div className="justify-self-end">
          <SoundKeys
            speed={speed}
            onSpeedChange={listening ? view.onSpeedChange : undefined}
            onOpenChange={onSettingsOpenChange}
            container={section}
          />
        </div>
      </div>
      {!listening && <output className="sr-only">{view.announcement}</output>}
    </section>
  );
}
