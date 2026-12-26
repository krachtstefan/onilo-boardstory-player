import { FieldError } from "@/components/ui/field-error";
import { t } from "@/i18n";
import type { Sections } from "@/section-editing";
import { readSectionFile } from "@/section-import";
import { type LibraryStory, editSections } from "@/story-library";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useId, useRef, useState } from "react";
import { FileInput } from "./file-input";
import { useDuration } from "./player-context";
import type { ImportFile } from "./section-file";
import { SectionList } from "./section-list";
import { SectionMenu } from "./section-menu";
import { useSave } from "./use-save";
import { videoStatusId } from "./video-status";

/**
 * The heading with the menu for all sections, and the list below it. What changes all sections at
 * once happens here, because the menu and the empty list can both start it.
 */
export function StorySections({
  story,
  onAnnounce,
}: {
  story: LibraryStory;
  onAnnounce: (message: string) => void;
}) {
  const duration = useDuration();
  // The file can't be checked without the length of the video.
  const isLocked = duration === 0;
  const { problem, setProblem, save } = useSave();
  const [pending, setPending] = useState<Sections>();
  const [isAsking, setIsAsking] = useState(false);
  /** Takes the focus when the control that had it goes away. */
  const heading = useRef<HTMLHeadingElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const reading = useRef<File | null>(null);
  const problemId = useId();

  const importFile: ImportFile = {
    disabled: isLocked,
    "aria-describedby": isLocked ? videoStatusId : problemId,
    onClick: () => fileInput.current?.click(),
  };

  async function read(file: File) {
    reading.current = file;
    const sections = await readSectionFile(file, duration);
    // Another file or a destructive action can supersede a slow read.
    if (reading.current !== file || !fileInput.current) return;
    reading.current = null;
    setProblem(sections ? "" : t("editor.importProblem"));
    if (!sections) return;
    if (story.sections.length > 0) setPending(sections);
    else await replace(sections, false);
  }

  async function replace(sections: Sections, confirmed: boolean) {
    // Another tab can add sections while the file is being read. Check again in the transaction.
    await save(async () => {
      const stored = await editSections(story, (current) =>
        confirmed || current.length === 0 ? sections : current,
      );
      if (stored) onAnnounce(t("editor.imported", { number: sections.length }));
      else if (!confirmed) setPending(sections);
    });
  }

  function askToRemoveAll() {
    reading.current = null;
    setIsAsking(true);
  }

  async function removeAll() {
    const removed = await save(() =>
      editSections(story, (sections) => (sections.length > 0 ? [] : sections)),
    );
    if (!removed) return;
    heading.current?.focus();
    onAnnounce(t("editor.allRemoved"));
  }

  return (
    <>
      <div className="mt-6 mb-3.5 flex flex-wrap items-center justify-between">
        <h2 ref={heading} tabIndex={-1} className="type-section-title">
          {t("editor.sections")}
        </h2>
        <SectionMenu
          ref={menuButton}
          describedBy={problemId}
          importFile={importFile}
          onRemoveAll={story.sections.length > 0 ? askToRemoveAll : undefined}
        />
        <FieldError id={problemId} className="mt-2 basis-full">
          {problem}
        </FieldError>
      </div>
      <SectionList
        story={story}
        heading={heading}
        importFile={importFile}
        onAnnounce={onAnnounce}
      />
      {/* Outside of the menu, which is gone by the time someone has chosen a file. */}
      <FileInput
        ref={fileInput}
        label={t("editor.importFile")}
        accept="application/json,.json"
        onFile={read}
      />
      <ConfirmDialog
        open={pending !== undefined}
        onCancel={() => setPending(undefined)}
        title={t("editor.importQuestion")}
        description={t("editor.importWarning")}
        action={t("editor.importAction")}
        onConfirm={() => {
          setPending(undefined);
          if (pending) void replace(pending, true);
        }}
        finalFocus={menuButton}
      />
      <ConfirmDialog
        open={isAsking}
        onCancel={() => setIsAsking(false)}
        title={t("editor.removeAllQuestion")}
        description={t("editor.removeAllWarning")}
        action={t("editor.removeAllAction")}
        onConfirm={() => {
          setIsAsking(false);
          void removeAll();
        }}
        // By the time the dialog has faded out, the heading usually has the focus.
        finalFocus={() => document.activeElement !== heading.current && menuButton.current}
      />
    </>
  );
}
