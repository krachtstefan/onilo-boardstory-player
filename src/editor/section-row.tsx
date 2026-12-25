import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { formatPreciseTime, parseTime } from "@/format-time";
import { t } from "@/i18n";
import {
  type EditableSection,
  moveSection,
  removeSection,
  renameSection,
  timeRange,
} from "@/section-editing";
import { type LibraryStory, editSections } from "@/story-library";
import { cn } from "cn";
import { Trash2Icon } from "lucide-react";
import { type RefObject, useId, useMemo } from "react";
import { z } from "zod";
import { SavedField } from "./saved-field";
import { useSave } from "./use-save";
import { videoStatusId } from "./video-status";

/** The columns of a row and of the header above. */
export const sectionColumns =
  "grid grid-cols-[2.5rem_5.5rem_minmax(0,1fr)_2.5rem] items-center gap-x-2";

/** The id of “(optional)” in the header, which describes every title field. */
export const optionalId = "section-title-optional";

/** The id of a row's number, which takes the focus when the row below goes away. */
const jumpButtonId = (id: string) => `section-${id}`;

const titleSchema = z.string().trim();

function startSchema({ from, to }: ReturnType<typeof timeRange>) {
  return z.string().transform((text, context) => {
    const start = parseTime(text);
    if (start !== undefined && start >= from && start <= to) return start;
    context.addIssue({
      code: "custom",
      message: t("editor.startRange", {
        from: formatPreciseTime(from),
        to: formatPreciseTime(to),
      }),
    });
    return z.NEVER;
  });
}

export function SectionRow({
  story,
  section: { id, start, title = "" },
  number,
  isCurrent,
  duration,
  heading,
  onJump,
  onAnnounce,
}: {
  story: LibraryStory;
  section: EditableSection;
  number: number;
  isCurrent: boolean;
  /** Zero until the video has loaded. */
  duration: number;
  /** Takes the focus when the whole list goes away. */
  heading: RefObject<HTMLElement | null>;
  onJump: (time: number) => void;
  onAnnounce: (message: string) => void;
}) {
  const errorClassName = "col-span-full mb-1.5";
  const { problem, save } = useSave();
  const problemId = useId();
  const { from, to } = timeRange(story.sections, number - 1, duration);
  const schema = useMemo(() => startSchema({ from, to }), [from, to]);

  async function remove() {
    const rest = await save(() => editSections(story, (current) => removeSection(current, id)));
    if (!rest) return;
    // The section before now also covers this part of the story.
    const before = rest[number - 2];
    (before ? document.getElementById(jumpButtonId(before.id)) : heading.current)?.focus();
    onAnnounce(t("editor.sectionRemoved", { number }));
  }

  return (
    <li
      aria-current={isCurrent ? "true" : undefined}
      className={cn(sectionColumns, "relative rounded-md py-1 pr-1 pl-2.5 aria-current:bg-accent")}
    >
      {/* Like the tall notch on the timeline. It appears once the title is stored. */}
      {title && (
        <span
          data-slot="title-mark"
          className="absolute top-6 left-0 h-5.5 w-1 -translate-y-1/2 rounded-xs bg-primary"
        />
      )}
      <Button
        id={jumpButtonId(id)}
        variant={isCurrent ? "default" : "outline"}
        size="icon"
        aria-label={t("editor.jump", { number })}
        className={cn(
          "row-start-1 type-action tabular-nums",
          !isCurrent && "text-primary",
          !isCurrent && title && "border-primary bg-accent-strong",
        )}
        onClick={() => onJump(start)}
      >
        {number}
      </Button>
      {number === 1 ? (
        // The first section always starts at 0.
        <Input
          disabled
          value={formatPreciseTime(start)}
          aria-label={t("editor.start", { number })}
          className="row-start-1 px-2.5 tabular-nums"
        />
      ) : (
        <SavedField
          saved={formatPreciseTime(start)}
          schema={schema}
          onSave={(next) =>
            editSections(story, (current) => moveSection(current, id, next, duration))
          }
          onSaved={(next, rechecked) => {
            if (!rechecked) onJump(next);
            onAnnounce(t("editor.sectionStarts", { number, time: formatPreciseTime(next) }));
          }}
          // The last section can't be checked without the length of the video.
          readOnly={duration === 0}
          aria-describedby={duration === 0 ? videoStatusId : undefined}
          aria-label={t("editor.start", { number })}
          className="row-start-1 px-2.5 tabular-nums"
          errorClassName={errorClassName}
        />
      )}
      <SavedField
        saved={title}
        schema={titleSchema}
        onSave={(next) => editSections(story, (current) => renameSection(current, id, next))}
        onSaved={() => onAnnounce(t("editor.sectionTitleSaved", { number }))}
        aria-label={t("editor.sectionTitle", { number })}
        aria-describedby={optionalId}
        className="col-start-3 row-start-1"
        errorClassName={errorClassName}
      />
      {number > 1 && (
        <>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("editor.remove", { number })}
            aria-describedby={problemId}
            className="col-start-4 row-start-1 hover:bg-accent-strong"
            onClick={remove}
          >
            <Trash2Icon />
          </Button>
          <FieldError id={problemId} className={errorClassName}>
            {problem}
          </FieldError>
        </>
      )}
    </li>
  );
}
