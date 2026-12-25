import { FieldError } from "@/components/ui/field-error";
import { Toaster, createToastManager } from "@/components/ui/toast";
import { formatPreciseTime } from "@/format-time";
import { t } from "@/i18n";
import { exactTime } from "@/player/exact-time";
import { addSection, refusalAt } from "@/section-editing";
import { type LibraryStory, editSections } from "@/story-library";
import { KeyButton } from "@/teacher/key-button";
import { useMediaPlayer, useMediaState } from "@vidstack/react";
import { PlusIcon } from "lucide-react";
import { useCallback, useId, useState } from "react";
import { type PlayerState, useDuration, usePlayerValue } from "./player-context";
import { useSave } from "./use-save";
import { videoStatusId } from "./video-status";

/**
 * Neither stops the video nor moves the focus, so a teacher can add sections while watching.
 * Disabled wherever no section can start, such as right after one was added.
 */
export function AddSection({
  story,
  onAnnounce,
}: {
  story: LibraryStory;
  onAnnounce: (message: string) => void;
}) {
  const { sections } = story;
  const player = useMediaPlayer();
  const isLoaded = useDuration() > 0;
  const refusal = usePlayerValue(
    useCallback(
      ({ currentTime, duration }: PlayerState) => refusalAt(sections, currentTime, duration),
      [sections],
    ),
  );
  const { problem, save } = useSave();
  const problemId = useId();
  const refusalId = useId();
  const fullscreen = useMediaState("fullscreen");
  const [toast] = useState(createToastManager);

  async function add() {
    if (!player) return;
    const start = exactTime(player);
    const { duration } = player.state;
    const next = await save(() =>
      editSections(story, (current) => addSection(current, start, duration)),
    );
    // A second press can come before the first one is stored. Then there is nothing to say.
    if (!next) return;
    const number = next.findIndex((section) => section.start === start) + 1;
    const message = t("editor.sectionStarts", { number, time: formatPreciseTime(start) });
    // Reusing the id replaces the previous toast and restarts its five seconds.
    if (player.state.fullscreen) toast.add({ id: "section", title: message });
    else onAnnounce(message);
  }

  return (
    <>
      <KeyButton
        shortcut="N"
        variant="outline"
        size="compact"
        disabled={refusal !== undefined}
        focusableWhenDisabled
        // While the video plays, it's disabled around the start of every section. A slow fade is calm.
        // The tighter padding keeps the row together at 200% zoom.
        className="gap-1.5 px-4 duration-300 @max-[540px]:px-3 data-disabled:[&_svg]:transition-colors data-disabled:[&_svg]:duration-300"
        aria-describedby={
          // While there is no video, its status says why nothing works yet.
          `${isLoaded ? refusalId : videoStatusId} ${problemId}`
        }
        onClick={add}
      >
        <PlusIcon />
        {t("editor.addSection")}
      </KeyButton>
      <span id={refusalId} hidden>
        {isLoaded && refusal && t(`editor.refusal.${refusal}`)}
      </span>
      {/* Leave the center of the picture clear for subtitles. */}
      <div className="absolute bottom-full left-0 max-w-104 group-data-fullscreen/player:max-w-[min(45%,26rem)]">
        <FieldError id={problemId} className="mt-0 bg-card px-4 py-2.5">
          {problem}
        </FieldError>
      </div>
      {fullscreen && !problem && (
        <Toaster
          manager={toast}
          label={t("editor.notifications")}
          className="absolute bottom-full left-4 mb-4 max-w-[min(45%,26rem)]"
        />
      )}
    </>
  );
}
