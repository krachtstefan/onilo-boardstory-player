import { callout } from "@/components/ui/callout";
import { t } from "@/i18n";
import { cn } from "cn";
import { HeadphonesIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { usePlayerToggles } from "./use-player-toggles";

/** Milliseconds a child has to read it. */
const READING_TIME = 5000;

/**
 * Whether to suggest headphones: the first time the sound is on during this take, once "Mehr" is
 * closed. `takeId` is null outside of a take.
 */
export function useHeadphoneHint(takeId: string | null, settingsOpen: boolean) {
  const { silent } = usePlayerToggles();
  /** The take that has had its hint. */
  const [hinted, setHinted] = useState<string | null>(null);
  const visible = takeId !== null && hinted !== takeId && !silent && !settingsOpen;
  useEffect(() => {
    if (!visible) return undefined;
    const done = () => setHinted(takeId);
    const timer = setTimeout(done, READING_TIME);
    return () => {
      clearTimeout(timer);
      done();
    };
  }, [visible, takeId]);
  return visible;
}

/** Points at "Ton aus" and never takes the focus. Stays mounted, so screen readers hear the text. */
export function HeadphoneHint({ visible }: { visible: boolean }) {
  return (
    <output className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-3.5 -translate-x-1/2">
      {visible && (
        <span
          className={cn(
            callout.box,
            "flex w-54 items-center gap-3 px-3.5 py-2 type-small-strong text-muted-foreground",
          )}
        >
          <HeadphonesIcon aria-hidden="true" className="size-6 shrink-0 text-primary" />
          {t("player.headphones")}
          <span className={cn(callout.arrow, "left-1/2 -translate-x-1/2")} />
        </span>
      )}
    </output>
  );
}
