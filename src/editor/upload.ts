import { addStory } from "@/story-library";
import { type VideoProblem, prepareVideo } from "./prepare-video";

/*
 * The one upload that can run in this tab. It goes on when the teacher leaves the editor, so
 * neither the upload nor its result can live in a component.
 */

export type Upload =
  | { status: "idle" | "running" }
  | { status: "saved"; id: string }
  | { status: "failed"; problem: VideoProblem | "notSaved" };

export const noUpload: Upload = { status: "idle" };

let upload: Upload = noUpload;
let watcher: ((upload: Upload) => void) | undefined;

function report(next: Upload) {
  upload = next;
  if (!watcher) return;
  watcher(next);
  // The editor has the result now. The next visit starts without it.
  if (next.status !== "running") upload = noUpload;
}

/** Saves a video as a new story, which then is the active one. Ignored while another one runs. */
export async function startUpload(file: File) {
  if (upload.status === "running") return;
  report({ status: "running" });
  report(await save(file));
}

async function save(file: File): Promise<Upload> {
  const story = await prepareVideo(file);
  if (typeof story === "string") return { status: "failed", problem: story };
  try {
    return { status: "saved", id: await addStory(story) };
  } catch {
    return { status: "failed", problem: "notSaved" };
  }
}

/**
 * Calls back after every change, and right away if an upload is running or ended while nobody was
 * watching. Each result arrives only once.
 */
export function watchUpload(onChange: (upload: Upload) => void) {
  watcher = onChange;
  if (upload.status !== "idle") report(upload);
  return () => {
    watcher = undefined;
  };
}
