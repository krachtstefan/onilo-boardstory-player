import { type StoredSubmission, saveSubmission } from "../submission-store";
import { exampleId } from "../story-library";
import { recordings, submissions } from "../database";
import { vi } from "vite-plus/test";

/** Emil read 1:00 to 1:30 of the example at the slower speed, unless told otherwise. */
export async function submit(id: string, changes: Partial<StoredSubmission> = {}, video?: Blob) {
  const { createdAt = Date.UTC(2026, 11, 18, 8, 15), assessment, ...submission } = changes;
  const clock = vi.spyOn(Date, "now").mockReturnValue(createdAt);
  try {
    await saveSubmission({
      id,
      storyId: exampleId,
      storyTitle: "Der Mond macht Pause",
      animal: "bird",
      name: "Emil",
      start: 60,
      end: 90,
      speed: 0.75,
      passageLabel: "Abschnitte 28–40",
      levels: [0, 0.4, 1],
      audio: new Blob([`voice of ${id}`], { type: "audio/webm" }),
      video: video ?? "/example.mp4",
      ...submission,
    });
  } finally {
    clock.mockRestore();
  }
  if (assessment) await submissions.update(id, { assessment });
}

export const deleteAllSubmissions = () => Promise.all([submissions.clear(), recordings.clear()]);
