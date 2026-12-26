import { t } from "@/i18n";
import type { PlaybackSpeed } from "@/playback-speed";
import { type ComponentProps, type ReactNode, type RefObject, useRef } from "react";
import { MainAction } from "./main-action";
import { MainCallout } from "./main-callout";
import { SoundKeys } from "./sound-keys";

/** What one phase puts into the console. */
export type ConsoleControls = {
  timeline: ReactNode;
  keys: ReactNode;
  main: Omit<ComponentProps<typeof MainAction>, "ref">;
  /** Without it the speed is locked. */
  onSpeedChange?: (speed: PlaybackSpeed) => void;
  /** Tells screen readers what has just happened. */
  announcement?: string;
  /** Points at the main action. */
  callout?: Omit<ComponentProps<typeof MainCallout>, "anchor" | "container"> | undefined;
  /** Points at "Ton aus". */
  soundHint?: ReactNode;
};

/**
 * The student console: a timeline above the phase's own keys, the main action and the keys that
 * never change. It stays mounted while the phases change. Its keys shrink when it gets narrow, so
 * they stay in one row.
 */
export function PlayerConsole({
  controls: { timeline, keys, main, onSpeedChange, announcement, callout, soundHint },
  speed,
  onSettingsOpenChange,
  mainAction,
}: {
  controls: ConsoleControls;
  speed: PlaybackSpeed;
  onSettingsOpenChange: (open: boolean) => void;
  mainAction?: RefObject<HTMLButtonElement | null>;
}) {
  const section = useRef<HTMLElement>(null);
  const ownMainAction = useRef<HTMLButtonElement>(null);
  const mainKey = mainAction ?? ownMainAction;
  return (
    <section ref={section} aria-label={t("player.controls")} className="@container/console">
      {timeline}
      <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-end">
        <div className="justify-self-start">{keys}</div>
        <MainAction ref={mainKey} {...main} />
        <div className="justify-self-end">
          <SoundKeys
            speed={speed}
            onSpeedChange={onSpeedChange}
            onOpenChange={onSettingsOpenChange}
            container={section}
            soundHint={soundHint}
          />
        </div>
      </div>
      {callout && <MainCallout {...callout} anchor={mainKey} container={section} />}
      <output className="sr-only">{announcement}</output>
    </section>
  );
}
