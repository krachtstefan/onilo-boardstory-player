import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { t } from "@/i18n";
import { CircleQuestionMarkIcon } from "lucide-react";
import { Fragment, useRef } from "react";

export type Shortcut = {
  /** Keys with spaces between them, and “+” where they belong together, such as “Umschalt + ← →”. */
  keys: string;
  /** What they do. */
  label: string;
};

/** A help button that lists the main keys of the player around it. */
export function ShortcutLegend({ shortcuts }: { shortcuts: readonly Shortcut[] }) {
  // On the body, the popover would be invisible in fullscreen.
  const box = useRef<HTMLDivElement>(null);
  const openedByKey = useRef(false);
  /** Afterwards the space bar plays the video. With the focus on a button, it would press that. */
  const focusPlayer = () =>
    box.current?.closest<HTMLElement>("[data-media-player]")?.focus({ preventScroll: true });
  return (
    <div ref={box}>
      <Popover
        onOpenChange={(open, { event, reason }) => {
          // Enter and the space bar also cause a click, but one that counts no clicks.
          const byKey = event instanceof MouseEvent && event.detail === 0;
          if (open) openedByKey.current = byKey;
          // A second click leaves the focus on the button, and Base UI doesn't ask where it should go.
          else if (reason === "trigger-press" && !byKey) focusPlayer();
        }}
      >
        <PopoverTrigger
          aria-label={t("playback.shortcuts")}
          render={
            <Button variant="ghost" size="icon">
              <CircleQuestionMarkIcon />
            </Button>
          }
        />
        <PopoverContent
          look="note"
          container={box}
          aria-label={t("playback.shortcuts")}
          finalFocus={() => {
            if (!openedByKey.current) focusPlayer();
            return openedByKey.current;
          }}
          // In a low window the legend scrolls, and keyboards need a way into it.
          tabIndex={0}
          className="max-h-(--available-height) overflow-y-auto"
        >
          <dl className="grid grid-cols-[auto_auto] items-center gap-x-4 gap-y-1.5">
            {shortcuts.map(({ keys, label }) => (
              <div key={keys} className="contents">
                <dt>
                  <Keys keys={keys} />
                </dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function Keys({ keys }: { keys: string }) {
  return keys.split(" ").map((key, index) => (
    <Fragment key={key}>
      {index > 0 && " "}
      {key === "+" ? (
        key
      ) : (
        <kbd className="inline-block min-w-6 rounded-sm border border-input bg-accent px-1.5 text-center font-sans">
          {key}
        </kbd>
      )}
    </Fragment>
  ));
}
