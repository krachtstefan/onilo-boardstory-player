import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { FieldError } from "@/components/ui/field-error";
import { t } from "@/i18n";
import { type StoredSubmission, assessSubmission, deleteSubmission } from "@/submission-store";
import { focusableHeading } from "@/use-heading-focus";
import { MicIcon } from "lucide-react";
import { useRef, useState } from "react";
import { AssessmentDialog } from "./assessment-dialog";
import { RecordingsTable, openButtonId } from "./recordings-table";
import { recordingTitle } from "./submissions";
import { recordingsTask } from "./tasks";
import { TeacherLayout } from "./teacher-layout";
import { useSubmissions } from "./use-submissions";

/** All submissions, and the one named by the address in a dialog. */
export function RecordingsPage({
  selectedId,
  onOpen,
  onClose,
}: {
  selectedId: string | undefined;
  onOpen: (id: string) => void;
  onClose: () => void;
}) {
  const { submissions, showStored } = useSubmissions();
  const { rows } = submissions;
  const [message, setMessage] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const selected = rows?.find(({ id }) => id === selectedId);
  // The dialog keeps its content while it fades out, even if the submission is gone by then.
  const [shown, setShown] = useState<StoredSubmission>();
  if (selected && selected !== shown) setShown(selected);
  const [deletingId, setDeletingId] = useState<string>();
  // Going forward to it again should say that it isn't available.
  if (deletingId && deletingId !== selectedId) setDeletingId(undefined);
  const isOpen = selected !== undefined || (shown !== undefined && deletingId === shown.id);
  const isUnavailable = rows && selectedId !== undefined && !isOpen;

  async function remove(submission: StoredSubmission) {
    setDeletingId(submission.id);
    try {
      await deleteSubmission(submission.id);
    } catch (error) {
      setDeletingId(undefined);
      throw error;
    }
    setMessage(t("recordings.deleted", { recording: recordingTitle(submission) }));
    showStored((stored) => stored.filter(({ id }) => id !== submission.id));
  }

  return (
    <TeacherLayout current={recordingsTask} intro={t("recordings.intro")}>
      <FieldError className="mt-4">{isUnavailable && t("recordings.unavailable")}</FieldError>
      <FieldError className="mt-4">
        {submissions.status === "failed" && t("recordings.notLoaded")}
      </FieldError>
      {rows?.length === 0 && (
        <Empty>
          <EmptyHeader>
            <EmptyMedia>
              <MicIcon />
            </EmptyMedia>
            <EmptyTitle>{t("recordings.none")}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}
      {rows && rows.length > 0 && (
        <RecordingsTable
          submissions={rows}
          searchRef={search}
          onOpen={(id) => {
            setMessage("");
            onOpen(id);
          }}
        />
      )}
      <output aria-live="polite" className="sr-only">
        {message}
      </output>
      {shown && (
        <AssessmentDialog
          submission={shown}
          open={isOpen}
          onClose={onClose}
          // A filter can hide the row, and the last submission takes the search along.
          finalFocus={() =>
            document.getElementById(openButtonId(shown.id)) ?? search.current ?? focusableHeading()
          }
          onSave={async (assessment) => {
            await assessSubmission(shown.id, assessment);
            setMessage(t("assessment.savedFor", { recording: recordingTitle(shown) }));
            showStored((stored) =>
              stored.map((row) => (row.id === shown.id ? { ...row, assessment } : row)),
            );
          }}
          onDelete={() => remove(shown)}
        />
      )}
    </TeacherLayout>
  );
}
