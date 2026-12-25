import { t } from "@/i18n";
import { maxTitleLength } from "@/story-library";

const MAX_BYTES = 500 * 1024 * 1024;
/** Longer edge of a still. The starting page shows it about half as wide. */
const STILL_SIZE = 1364;
/** A broken file can leave a browser waiting forever. */
const PATIENCE = 30_000;

export type VideoProblem = "wrongFile" | "unplayable";

/** Checks a chosen file and reads what a story needs from it, or says what is wrong. */
export async function prepareVideo(
  file: File,
): Promise<{ title: string; video: Blob; still: Blob } | VideoProblem> {
  if (!/\.mp4$/i.test(file.name) || file.size > MAX_BYTES) return "wrongFile";
  try {
    // Every MP4 file names its type in the first box.
    if ((await file.slice(4, 8).text()) !== "ftyp") return "wrongFile";
    // Some systems don't know the type of an MP4 file, but Safari needs it to play one.
    const video = new Blob([file], { type: "video/mp4" });
    return { title: titleFrom(file.name), video, still: await captureStill(video) };
  } catch {
    return "unplayable";
  }
}

function titleFrom(fileName: string) {
  // macOS can hand over "ä" as two characters.
  const name = fileName.normalize("NFC").replace(/\.mp4$/i, "");
  return name.trim().slice(0, maxTitleLength).trim() || t("editor.untitled");
}

/** The picture a tenth into the video, as JPEG. Fails if the browser can't decode one. */
async function captureStill(file: Blob) {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  const signal = AbortSignal.timeout(PATIENCE);
  try {
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    const loaded = next(video, "loadeddata", signal);
    video.src = url;
    await loaded;
    const { videoWidth: width, videoHeight: height, duration } = video;
    if (!width || !height || !Number.isFinite(duration)) throw new Error("No picture");
    const seeked = next(video, "seeked", signal);
    video.currentTime = duration * 0.1;
    await seeked;
    const scale = Math.min(1, STILL_SIZE / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Cannot draw the still");
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (still) => (still ? resolve(still) : reject(new Error("No still"))),
        "image/jpeg",
        0.82,
      );
    });
  } finally {
    // Frees the decoder. Without this it lives until the element is collected.
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

/** Waits for one event, and fails if the video does or it takes too long. */
function next(video: HTMLVideoElement, type: string, signal: AbortSignal) {
  return new Promise((resolve, reject) => {
    video.addEventListener(type, resolve, { once: true });
    video.addEventListener("error", reject, { once: true });
    signal.addEventListener("abort", reject, { once: true });
  });
}
