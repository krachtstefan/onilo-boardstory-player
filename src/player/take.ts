import type { PlaybackSpeed } from "@/playback-speed";
import type { AttemptEvent } from "./attempt";
import { barsOf, measure, watchSilence } from "./loudness";
import { closeMicrophone, microphoneProblem, openMicrophone } from "./microphone";

/** Seconds between two measurements of the loudness. */
const MEASURE_EVERY = 0.1;
/** Milliseconds the video may load before the take ends. */
const LONGEST_STALL = 5000;
/** Milliseconds to wait for the recorder's last data. */
const LONGEST_FINISH = 3000;

export type RunningTake = {
  /** The student is done. */
  stop: () => void;
  /** Turns off everything the take has turned on. Nothing is reported afterwards. */
  release: () => void;
};

/**
 * Opens the microphone, then plays the story and records the voice alongside it. Works on the
 * <video> itself, because the player blocks requests to play or seek during a take. Everything that
 * happens goes to `send`.
 */
export function startTake({
  id,
  start,
  speed,
  video,
  send,
  onLevel,
}: {
  id: string;
  /** Where the passage starts in the story. */
  start: number;
  speed: PlaybackSpeed;
  video: HTMLVideoElement;
  send: (event: AttemptEvent) => void;
  /** Gets the loudness from 0 to 1, ten times a second. */
  onLevel: (level: number) => void;
}): RunningTake {
  let state: "opening" | "recording" | "ending" | "released" = "opening";
  const listeners = new AbortController();
  const { signal } = listeners;
  let microphone: MediaStream | undefined;
  let sound: AudioContext | undefined;
  let recorder: MediaRecorder | undefined;
  let recorderStopped = false;
  const timers: { measure?: number; stall?: number | undefined; finish?: number } = {};
  const chunks: Blob[] = [];
  const levels: number[] = [];
  let heardAnything = false;
  let end = start;

  function closeAll() {
    listeners.abort();
    window.clearInterval(timers.measure);
    window.clearTimeout(timers.stall);
    window.clearTimeout(timers.finish);
    if (microphone) closeMicrophone(microphone);
    if (sound && sound.state !== "closed") void sound.close();
  }

  function release() {
    if (state === "released") return;
    // After "ending" the video belongs to the review.
    if (state !== "ending") video.pause();
    state = "released";
    if (recorder && recorder.state !== "inactive") recorder.stop();
    closeAll();
  }

  function fail(error: unknown, problem = microphoneProblem(error)) {
    if (state !== "opening") return;
    release();
    send({ type: "failed", problem });
  }

  async function open() {
    const opened = await openMicrophone();
    // The student may have cancelled while the browser was asking.
    if (state !== "opening") {
      closeMicrophone(opened);
      return;
    }
    microphone = opened;
    for (const track of opened.getAudioTracks()) {
      track.addEventListener("ended", () => interrupt("disconnected"), { signal });
    }
    const hear = listenTo(opened);
    const created = new MediaRecorder(opened);
    recorder = created;
    created.addEventListener("dataavailable", ({ data }) => chunks.push(data));
    created.addEventListener("start", () => begin(created, hear), { signal });
    created.addEventListener("stop", () => {
      recorderStopped = true;
      if (state === "recording") interrupt("disconnected");
      else finish();
    });
    await moveTo(video, start, signal);
    if (state !== "opening") return;
    video.playbackRate = speed;
    video.addEventListener("playing", () => startRecorder(created), { once: true, signal });
    await video.play();
  }

  function startRecorder(created: MediaRecorder) {
    try {
      created.start();
    } catch (error) {
      fail(error, "failed");
    }
  }

  function listenTo(stream: MediaStream) {
    const context = new AudioContext();
    sound = context;
    void context.resume();
    const analyser = context.createAnalyser();
    analyser.fftSize = 8192;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    return () => {
      if (context.state !== "running") return undefined;
      analyser.getFloatTimeDomainData(samples);
      return measure(samples);
    };
  }

  function begin(created: MediaRecorder, hear: ReturnType<typeof listenTo>) {
    if (state !== "opening") return;
    state = "recording";
    video.addEventListener("ended", () => finishWith({ type: "stop" }), { signal });
    video.addEventListener("error", () => interrupt("stalled"), { signal });
    // At the end of the story, "pause" comes just before "ended".
    video.addEventListener("pause", () => !video.ended && interrupt("paused"), { signal });
    video.addEventListener(
      "waiting",
      () => {
        if (created.state === "recording") created.pause();
        timers.stall ??= window.setTimeout(() => interrupt("stalled"), LONGEST_STALL);
      },
      { signal },
    );
    video.addEventListener(
      "playing",
      () => {
        window.clearTimeout(timers.stall);
        timers.stall = undefined;
        if (created.state === "paused") created.resume();
      },
      { signal },
    );
    const watch = watchSilence();
    let wasSilent = false;
    timers.measure = window.setInterval(() => {
      const measured = created.state === "recording" ? hear() : undefined;
      if (!measured) return;
      const { level, heard } = measured;
      levels.push(level);
      onLevel(level);
      heardAnything ||= heard;
      const silent = watch(heard, MEASURE_EVERY);
      if (silent !== wasSilent) send({ type: "hearing", heard: !silent });
      wasSilent = silent;
    }, MEASURE_EVERY * 1000);
    send({ type: "ready" });
  }

  function interrupt(reason: Extract<AttemptEvent, { type: "interrupted" }>["reason"]) {
    if (state === "recording") finishWith({ type: "interrupted", reason });
    else if (reason === "disconnected") fail(undefined, "missing");
  }

  function finishWith(event: AttemptEvent) {
    if (state !== "recording") return;
    state = "ending";
    // The passage ends here, however long the recorder takes.
    end = video.currentTime;
    listeners.abort();
    window.clearInterval(timers.measure);
    window.clearTimeout(timers.stall);
    video.pause();
    send(event);
    if (recorderStopped) {
      finish();
      return;
    }
    if (recorder && recorder.state !== "inactive") recorder.stop();
    timers.finish = window.setTimeout(finish, LONGEST_FINISH);
  }

  function finish() {
    if (state !== "ending") return;
    state = "released";
    closeAll();
    send({
      type: "finished",
      take: {
        id,
        passage: { start, end, speed },
        audio: new Blob(chunks, { type: recorder?.mimeType ?? "" }),
        levels: barsOf(levels),
        // Without a single measurement nobody knows.
        silent: levels.length > 0 && !heardAnything,
      },
    });
  }

  document.addEventListener(
    "visibilitychange",
    () => {
      if (!document.hidden) return;
      if (state === "opening") send({ type: "cancel" });
      else interrupt("hidden");
    },
    { signal },
  );
  // An error after a cancelled start is only an echo of the cancellation.
  open().catch((error: unknown) => fail(error, microphone ? "failed" : undefined));

  return { stop: () => finishWith({ type: "stop" }), release };
}

/** Stops the video at this moment of the story, without a jump if it is already there. */
async function moveTo(video: HTMLVideoElement, time: number, signal: AbortSignal) {
  video.pause();
  if (Math.abs(video.currentTime - time) > 0.01) video.currentTime = time;
  else if (!video.seeking) return;
  await new Promise<void>((resolve) => {
    video.addEventListener("seeked", () => resolve(), { once: true, signal });
  });
}
