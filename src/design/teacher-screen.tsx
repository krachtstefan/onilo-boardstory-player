import { exampleStory } from "@/example-story";
import { AssessmentDialog } from "@/teacher/assessment-dialog";
import { RecordingsTable, openButtonId } from "@/teacher/recordings-table";
import { type Assessment, recordingTitle } from "@/teacher/submissions";
import { TeacherLayout } from "@/teacher/teacher-layout";
import { useRef, useState } from "react";
import { assessedSubmissionId, submissions as fixtures, voiceLevels } from "./fixtures";

/** The recordings table and its dialog. Assessments last until the page reloads. */
export function TeacherScreen({
  dialogOpen,
  onDialogOpenChange,
}: {
  dialogOpen: boolean;
  onDialogOpenChange: (open: boolean) => void;
}) {
  const [submissions, setSubmissions] = useState(fixtures);
  const [selectedId, setSelectedId] = useState(assessedSubmissionId);
  const [message, setMessage] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const selected = submissions.find(({ id }) => id === selectedId);

  const save = (assessment: Assessment) => {
    setSubmissions(
      submissions.map((submission) =>
        submission.id === selectedId ? { ...submission, assessment } : submission,
      ),
    );
    if (selected) setMessage(`Bewertung gespeichert: ${recordingTitle(selected)}.`);
    onDialogOpenChange(false);
  };

  return (
    <TeacherLayout
      current="/recordings"
      title="Aufnahmen"
      intro="Hören Sie die Leseaufnahmen Ihrer Schülerinnen und Schüler an und bewerten Sie sie."
    >
      <RecordingsTable
        submissions={submissions}
        searchRef={search}
        onOpen={(id) => {
          setSelectedId(id);
          setMessage("");
          onDialogOpenChange(true);
        }}
      />
      <output className="sr-only">{message}</output>
      {selected && (
        <AssessmentDialog
          open={dialogOpen}
          onClose={() => onDialogOpenChange(false)}
          // A saved assessment can filter the row away.
          finalFocus={() => document.getElementById(openButtonId(selectedId)) ?? search.current}
          submission={selected}
          videoUrl={exampleStory.videoUrl}
          levels={voiceLevels}
          onSave={save}
        />
      )}
    </TeacherLayout>
  );
}
