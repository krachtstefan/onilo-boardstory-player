import { t } from "@/i18n";
import { type LibraryStory, maxTitleLength, renameStory } from "@/story-library";
import { useEffect, useEffectEvent, useId, useRef } from "react";
import { z } from "zod";
import { SavedField } from "./saved-field";

const titleSchema = z
  .string()
  .trim()
  .min(1, t("editor.titleMissing"))
  .max(maxTitleLength, t("editor.titleTooLong", { max: maxTitleLength }));

/** A new story only has its file name as title, so the field starts selected, once. */
export function StoryTitle({
  story,
  isNew,
  onSelected,
  onAnnounce,
}: {
  story: LibraryStory;
  isNew: boolean;
  onSelected: () => void;
  onAnnounce: (message: string) => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const fieldId = useId();
  const selectText = useEffectEvent(() => {
    field.current?.focus();
    field.current?.select();
    onSelected();
  });
  useEffect(() => {
    if (isNew) selectText();
  }, [isNew]);
  return (
    <div>
      {/* As large as “Abschnitte” below and the labels in the assessment dialog. */}
      <label htmlFor={fieldId} className="mb-2 block type-section-title">
        {t("editor.title")}
      </label>
      <SavedField
        ref={field}
        id={fieldId}
        saved={story.title}
        schema={titleSchema}
        onSave={(next) => renameStory(story, next)}
        onSaved={() => onAnnounce(t("editor.titleSaved"))}
      />
    </div>
  );
}
