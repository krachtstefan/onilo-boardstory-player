import { type StoredSubmission, readSubmissions, watchSubmissions } from "@/submission-store";
import { useEffect, useState } from "react";

type Submissions =
  | { status: "loading" | "failed"; rows?: undefined }
  | { status: "ready"; rows: readonly StoredSubmission[] };

/** The submissions as they are stored right now, newest first. */
export function useSubmissions() {
  const [submissions, setSubmissions] = useState<Submissions>({ status: "loading" });
  useEffect(
    () =>
      watchSubmissions(
        (rows) => setSubmissions({ status: "ready", rows }),
        () => setSubmissions({ status: "failed" }),
      ),
    [],
  );
  return {
    submissions,
    /** Shows a change that has just been stored, without waiting for the database to report it. */
    refresh: async () => setSubmissions({ status: "ready", rows: await readSubmissions() }),
  };
}
