import { exampleStory } from "@/example-story";
import { AssessmentDialog } from "@/teacher/assessment-dialog";
import { RecordingsTable, openButtonId } from "@/teacher/recordings-table";
import { type Assessment, type Submission, recordingTitle } from "@/teacher/submissions";
import { TeacherLayout } from "@/teacher/teacher-layout";
import { useRef, useState } from "react";
import { assessedSubmissionId, submissions as fixtures, voiceLevels } from "./fixtures";

/** The design route keeps assessments while the switcher visits student screens. */
export function useDemoSubmissions() {
  const [submissions, setSubmissions] = useState(fixtures);
  function onAssess(id: string, assessment: Assessment) {
    setSubmissions((rows) => rows.map((row) => (row.id === id ? { ...row, assessment } : row)));
  }
  return { submissions, onAssess };
}

export function TeacherScreen({
  submissions,
  onAssess,
  dialogOpen,
  onDialogOpenChange,
}: {
  submissions: readonly Submission[];
  onAssess: (id: string, assessment: Assessment) => void;
  dialogOpen: boolean;
  onDialogOpenChange: (open: boolean) => void;
}) {
  const [selectedId, setSelectedId] = useState(assessedSubmissionId);
  const [message, setMessage] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const selected = submissions.find(({ id }) => id === selectedId);

  const save = (assessment: Assessment) => {
    onAssess(selectedId, assessment);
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
