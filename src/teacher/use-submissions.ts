import { type StoredSubmission, readSubmissions, watchSubmissions } from "@/submission-store";
import { useEffect, useState } from "react";

type Submissions =
  | { status: "loading"; rows?: undefined }
  /** Keeps what it had, because the teacher may be writing about one of them. */
  | { status: "failed"; rows: readonly StoredSubmission[] | undefined }
  | { status: "ready"; rows: readonly StoredSubmission[] };

/** The submissions as they are stored right now, newest first. */
export function useSubmissions() {
  const [submissions, setSubmissions] = useState<Submissions>({ status: "loading" });
  useEffect(
    () =>
      watchSubmissions(
        (rows) => setSubmissions({ status: "ready", rows }),
        () => setSubmissions(({ rows }) => ({ status: "failed", rows })),
      ),
    [],
  );
  return {
    submissions,
    /**
     * Shows a change that has just been stored, without waiting for the database to report it. Never
     * fails, because the change is stored either way.
     */
    refresh: () =>
      readSubmissions().then(
        (rows) => setSubmissions({ status: "ready", rows }),
        () => setSubmissions(({ rows }) => ({ status: "failed", rows })),
      ),
  };
}
