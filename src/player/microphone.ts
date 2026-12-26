import type { StartProblem } from "./attempt";

/** Whether the browser is going to ask for the microphone. If it won't say, better explain it. */
export async function willAsk() {
  try {
    const { state } = await navigator.permissions.query({ name: "microphone" });
    return state === "prompt";
  } catch {
    return true;
  }
}

/**
 * Opens the microphone, and the browser's question if there is one. Noise suppression can turn a
 * quiet child into complete silence, so it stays off.
 */
export function openMicrophone() {
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true },
  });
}

/** Milliseconds an open microphone may take to send something. */
const LONGEST_WARM_UP = 5000;

/**
 * Whether sound arrives, even if it's silence. A wireless headset can need seconds after it opens,
 * and a recorder only says that it has started once it gets something.
 */
export async function sendsSound(stream: MediaStream, signal: AbortSignal) {
  signal.throwIfAborted();
  const probe = new MediaRecorder(stream);
  let timer: number | undefined;
  let abort: (() => void) | undefined;
  try {
    return await new Promise<boolean>((resolve, reject) => {
      probe.addEventListener("start", () => resolve(true), { once: true, signal });
      abort = () => reject(signal.reason);
      signal.addEventListener("abort", abort, { once: true });
      timer = window.setTimeout(() => resolve(false), LONGEST_WARM_UP);
      probe.start();
    });
  } finally {
    if (abort) signal.removeEventListener("abort", abort);
    window.clearTimeout(timer);
    if (probe.state !== "inactive") probe.stop();
  }
}

export function closeMicrophone(stream: MediaStream) {
  for (const track of stream.getTracks()) track.stop();
}

/** The names `getUserMedia` uses. Every browser has the same ones. */
const problems: Record<string, StartProblem> = {
  NotAllowedError: "blocked",
  SecurityError: "blocked",
  NotFoundError: "missing",
  OverconstrainedError: "missing",
  NotReadableError: "busy",
  AbortError: "busy",
};

/** Why the microphone didn't open. */
export function microphoneProblem(error: unknown): StartProblem {
  return (error instanceof DOMException && problems[error.name]) || "failed";
}
