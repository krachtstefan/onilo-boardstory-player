import { t } from "@/i18n";
import type { PlaybackSpeed } from "@/playback-speed";
import { type ComponentProps, type ReactNode, type Ref, useRef } from "react";
import { MainAction } from "./main-action";
import { SoundKeys } from "./sound-keys";

/** What one phase puts into the console. */
export type ConsoleControls = {
  timeline: ReactNode;
  keys: ReactNode;
  main: Omit<ComponentProps<typeof MainAction>, "ref">;
  /** Without it the speed is locked. */
  onSpeedChange?: (speed: PlaybackSpeed) => void;
  /** Tells screen readers that the phase has changed. */
  announcement?: string;
};

/**
 * The student console: a timeline above the phase's own keys, the main action and the keys that
 * never change. It stays mounted while the phases change. Its keys shrink when it gets narrow, so
 * they stay in one row.
 */
export function PlayerConsole({
  controls: { timeline, keys, main, onSpeedChange, announcement },
  speed,
  onSettingsOpenChange,
  mainAction = null,
}: {
  controls: ConsoleControls;
  speed: PlaybackSpeed;
  onSettingsOpenChange: (open: boolean) => void;
  mainAction?: Ref<HTMLButtonElement>;
}) {
  const section = useRef<HTMLElement>(null);
  return (
    <section ref={section} aria-label={t("player.controls")} className="@container/console">
      {timeline}
      <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-end">
        <div className="justify-self-start">{keys}</div>
        <MainAction ref={mainAction} {...main} />
        <div className="justify-self-end">
          <SoundKeys
            speed={speed}
            onSpeedChange={onSpeedChange}
            onOpenChange={onSettingsOpenChange}
            container={section}
          />
        </div>
      </div>
      <output className="sr-only">{announcement}</output>
    </section>
  );
}
