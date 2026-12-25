import { Button, buttonVariants } from "@/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@/components/ui/combobox";
import { FieldError } from "@/components/ui/field-error";
import { t } from "@/i18n";
import {
  type Library,
  type LibraryStory,
  deleteStory,
  exampleId,
  openStory,
  resetExample,
} from "@/story-library";
import { ConfirmButton } from "@/teacher/confirm-button";
import { Link } from "@tanstack/react-router";
import { MonitorPlayIcon, RotateCcwIcon, Trash2Icon } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useSave } from "./use-save";

/** As wide as “Zurücksetzen” needs, so nothing moves when the other button takes its place. */
const lastButton = "min-w-36.5";

/** The title in the list. The example stays recognizable after someone has renamed it. */
const label = ({ id, title }: LibraryStory) =>
  id === exampleId ? t("editor.exampleOption", { title }) : title;

/**
 * Lists every story. The open one is always the active one. Its controls are part of the editor's
 * row, with the messages below.
 */
export function StoryPicker({
  library: { stories, active },
  videoMissing,
  onAnnounce,
}: {
  library: Library;
  videoMissing: boolean;
  onAnnounce: (message: string) => void;
}) {
  // Storing the choice can take a moment. Until then the list shows it instead of jumping back, and
  // the button that deletes or resets a story already means this one.
  const [choice, setChoice] = useState<{ id: string; madeIn: string }>();
  if (choice && (choice.madeIn !== active.id || !stories.some(({ id }) => id === choice.id))) {
    setChoice(undefined);
  }
  const shown = stories.find(({ id }) => id === choice?.id) ?? active;
  // The list closes when another story opens by itself, after an upload or from another tab.
  const [listOpenFor, setListOpenFor] = useState<string>();
  if (listOpenFor && listOpenFor !== shown.id) setListOpenFor(undefined);
  const { problem, save } = useSave();
  const box = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLButtonElement>(null);
  const id = useId();
  const problemId = `${id}-problem`;
  const missingId = `${id}-missing`;

  async function choose(storyId: string) {
    setChoice({ id: storyId, madeIn: active.id });
    const opened = await save(() => openStory(storyId).then(() => true));
    if (!opened) setChoice(undefined);
  }

  async function remove() {
    const deleted = await save(() => deleteStory(shown.id).then(() => true));
    // The button goes away with the story. The one in its place resets the example.
    if (deleted) picker.current?.focus();
  }

  async function reset() {
    const done = await save(() => resetExample().then(() => true));
    if (done) onAnnounce(t("editor.exampleReset"));
  }

  return (
    <>
      {/* Its width comes from the window and the buttons beside it, never from a title. */}
      <div ref={box} className="max-w-120 min-w-0 flex-1 basis-80">
        <Combobox
          open={listOpenFor !== undefined}
          onOpenChange={(open) => setListOpenFor(open ? shown.id : undefined)}
          items={stories}
          value={shown}
          itemToStringLabel={label}
          isItemEqualToValue={(story, other) => story.id === other.id}
          onValueChange={(story, { reason }) => {
            // Typing on the closed control would also choose a story, without showing the list.
            if (story && reason === "item-press") void choose(story.id);
          }}
        >
          <ComboboxTrigger
            ref={picker}
            aria-label={t("editor.story")}
            aria-describedby={`${missingId} ${problemId}`}
          />
          <ComboboxContent container={box} aria-label={t("editor.stories")}>
            <ComboboxInput
              aria-label={t("editor.searchStories")}
              placeholder={t("editor.searchStories")}
            />
            <ComboboxEmpty>{t("editor.noStoryFound")}</ComboboxEmpty>
            <ComboboxList aria-label={t("editor.stories")}>
              {(story: LibraryStory) => (
                <ComboboxItem key={story.id} value={story}>
                  {label(story)}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>
      <OpenInPlayer describedBy={videoMissing ? missingId : undefined} />
      {shown.id === exampleId ? (
        <ConfirmButton
          key={shown.id}
          variant="destructive"
          size="compact"
          className={lastButton}
          aria-label={t("editor.resetName")}
          aria-describedby={problemId}
          question={t("editor.resetQuestion")}
          warning={t("editor.resetWarning")}
          action={t("editor.reset")}
          onConfirm={reset}
        >
          <RotateCcwIcon />
          {t("editor.reset")}
        </ConfirmButton>
      ) : (
        <ConfirmButton
          key={shown.id}
          variant="destructive"
          size="compact"
          className={lastButton}
          aria-label={t("editor.deleteName")}
          aria-describedby={problemId}
          question={t("editor.deleteQuestion")}
          warning={t("editor.deleteWarning", { title: shown.title })}
          action={t("editor.delete")}
          onConfirm={remove}
        >
          <Trash2Icon />
          {t("editor.delete")}
        </ConfirmButton>
      )}
      <FieldError id={missingId} className="order-last mt-0 basis-full">
        {videoMissing && t("editor.videoMissing")}
      </FieldError>
      <FieldError id={problemId} className="order-last mt-0 basis-full">
        {problem}
      </FieldError>
    </>
  );
}

/** Without its video, the story doesn't open there. Then the link is a disabled button. */
function OpenInPlayer({ describedBy }: { describedBy: string | undefined }) {
  const content = (
    <>
      <MonitorPlayIcon />
      {t("editor.openPlayer")}
    </>
  );
  return describedBy ? (
    <Button
      variant="outline"
      size="compact"
      disabled
      focusableWhenDisabled
      aria-describedby={describedBy}
    >
      {content}
    </Button>
  ) : (
    <Link to="/player" className={buttonVariants({ variant: "outline", size: "compact" })}>
      {content}
    </Link>
  );
}
