import type { PlaybackSpeed } from "@/playback-speed";
import type { AttemptEvent, StartProblem } from "./attempt";
import { countDown } from "./countdown";
import { barsOf, measure, watchSilence } from "./loudness";
import { closeMicrophone, microphoneProblem, openMicrophone, sendsSound } from "./microphone";

/** Milliseconds between two measurements of the loudness. */
const MEASURE_EVERY = 100;
/** Milliseconds between two looks at the video's clock, and how long it may stand still. */
const LOOK_EVERY = 50;
const LONGEST_PAUSE = 200;
/** Seconds the story may be ahead when the recorder starts, measured at the child's reading speed. */
const ON_TIME = 0.1;
/**
 * The same for the second try, and for the recorder's first sound. Sound that a slow microphone
 * delivers late isn't lost, and a stricter limit would keep such a microphone from ever recording.
 */
const NEARLY_ON_TIME = 0.3;
/** Milliseconds allowed from microphone access to readiness, without the countdown, and for each later stall. */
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
 * Opens the microphone and counts down, then plays the story and records the voice alongside it.
 * Works on the <video> itself, because the player blocks requests to play or seek during a take.
 * Everything that happens goes to `send`.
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
  let clock: ReturnType<typeof watchClock> | undefined;
  const timers: {
    startup?: number;
    measure?: number;
    stall?: number | undefined;
    finish?: number;
  } = {};
  const chunks: Blob[] = [];
  const levels: number[] = [];
  let heardAnything = false;
  let end = start;

  function stopListening() {
    listeners.abort();
    clock?.stop();
    window.clearTimeout(timers.startup);
    window.clearInterval(timers.measure);
    window.clearTimeout(timers.stall);
  }

  function closeAll() {
    stopListening();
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

  function fail(problem: StartProblem) {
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
    let deadline = performance.now() + LONGEST_STALL;
    for (const track of opened.getAudioTracks()) {
      track.addEventListener("ended", () => interrupt("disconnected"), { signal });
    }
    if (!(await sendsSound(opened, signal))) {
      fail("busy");
      return;
    }
    if (state !== "opening") return;
    // The probe reports a busy microphone itself. Seeking and starting share what time is left.
    timers.startup = window.setTimeout(() => fail("failed"), startupTimeLeft(deadline));
    const hear = listenTo(opened);
    await moveTo(video, start, signal);
    signal.throwIfAborted();
    // The child gets time to look at the first words. That doesn't count against the start.
    const left = startupTimeLeft(deadline);
    window.clearTimeout(timers.startup);
    await countDown((count) => send({ type: "counting", count }), signal);
    signal.throwIfAborted();
    deadline = performance.now() + left;
    timers.startup = window.setTimeout(() => fail("failed"), left);
    video.playbackRate = speed;
    video.addEventListener(
      "ended",
      () => {
        if (state === "opening") fail("failed");
        else finishWith({ type: "stop" });
      },
      { signal },
    );
    function onPause() {
      // At the end of the story, "pause" comes just before "ended".
      if (video.paused && !video.ended) interrupt("paused");
    }

    // Chrome can deliver "playing" after the opening words have already gone by.
    // Retry from the requested position, without another countdown or a new deadline.
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0) await moveTo(video, start, signal);
      signal.throwIfAborted();
      startupTimeLeft(deadline);
      video.addEventListener("pause", onPause, { signal });
      const initialTime = video.currentTime;
      await video.play();
      signal.throwIfAborted();
      startupTimeLeft(deadline);
      const isOnTime = atOpening(attempt === 0 ? ON_TIME : NEARLY_ON_TIME);
      if (isOnTime && (await recordOpening(opened, hear, initialTime, deadline))) return;
      video.removeEventListener("pause", onPause);
    }
    fail("failed");
  }

  function atOpening(tolerance: number) {
    return Math.abs(video.currentTime - start) / speed <= tolerance;
  }

  /** False if the actual recorder, rather than the warm-up probe, missed the opening. */
  async function recordOpening(
    stream: MediaStream,
    hear: ReturnType<typeof listenTo>,
    initialTime: number,
    deadline: number,
  ) {
    const created = new MediaRecorder(stream);
    recorder = created;
    const capture = new AbortController();
    created.addEventListener("dataavailable", ({ data }) => chunks.push(data), {
      signal: capture.signal,
    });
    created.addEventListener(
      "stop",
      () => {
        if (state !== "ending") interrupt("disconnected");
        finish();
      },
      { signal: capture.signal },
    );
    // start() changes state immediately; the event waits for actual audio.
    created.start();
    const watched = watchClock(video, {
      stands() {
        if (created.state === "recording") created.pause();
        if (state === "recording")
          timers.stall ??= window.setTimeout(() => interrupt("stalled"), LONGEST_STALL);
      },
      moves() {
        window.clearTimeout(timers.stall);
        timers.stall = undefined;
        if (created.state === "paused") created.resume();
      },
    });
    clock = watched;
    await untilEvent(created, "start", signal);
    signal.throwIfAborted();
    if (video.currentTime <= initialTime) watched.stand();
    while (created.state === "paused") await untilEvent(created, "resume", signal);
    signal.throwIfAborted();
    startupTimeLeft(deadline);
    if (video.paused) throw new Error("Playback stopped during recording startup");
    if (created.state === "inactive") return true; // Its stop listener reports the failure.
    if (!atOpening(NEARLY_ON_TIME)) {
      capture.abort();
      watched.stop();
      chunks.length = 0;
      created.stop();
      return false;
    }
    begin(created, hear);
    return true;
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
    window.clearTimeout(timers.startup);
    state = "recording";
    const watch = watchSilence();
    let wasSilent = false;
    timers.measure = window.setInterval(() => {
      const measured = created.state === "recording" ? hear() : undefined;
      if (!measured) return;
      const { level, heard } = measured;
      levels.push(level);
      onLevel(level);
      heardAnything ||= heard;
      const silent = watch(heard, MEASURE_EVERY / 1000);
      if (silent !== wasSilent) send({ type: "hearing", heard: !silent });
      wasSilent = silent;
    }, MEASURE_EVERY);
    send({ type: "ready" });
  }

  function interrupt(reason: Extract<AttemptEvent, { type: "interrupted" }>["reason"]) {
    if (state === "recording") finishWith({ type: "interrupted", reason });
    else fail(reason === "disconnected" ? "missing" : "failed");
  }

  function finishWith(event: AttemptEvent) {
    if (state !== "recording") return;
    state = "ending";
    // The passage ends here, however long the recorder takes.
    video.pause();
    end = video.currentTime;
    stopListening();
    send(event);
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
        storyDuration: video.duration,
        // Without a single measurement nobody knows.
        silent: levels.length > 0 && !heardAnything,
      },
    });
  }

  function onVisibilityChange() {
    if (!document.hidden) return;
    if (state === "opening") {
      release();
      send({ type: "cancel" });
    } else interrupt("hidden");
  }

  // The video can fail before playback, while seeking to the start.
  video.addEventListener("error", () => interrupt("stalled"), { signal });
  document.addEventListener("visibilitychange", onVisibilityChange, { signal });
  // The child may have switched tabs while the browser checked the permission.
  if (document.hidden) onVisibilityChange();
  else open().catch((error: unknown) => fail(microphone ? "failed" : microphoneProblem(error)));

  return { stop: () => finishWith({ type: "stop" }), release };
}

/** A late event can run before an already-due timeout. Check the clock before proceeding. */
function startupTimeLeft(deadline: number) {
  const left = deadline - performance.now();
  if (left <= 0) throw new Error("Recording startup timed out");
  return left;
}

/** Stops the video at this moment of the story, without a jump if it is already there. */
async function moveTo(video: HTMLVideoElement, time: number, signal: AbortSignal) {
  video.pause();
  if (Math.abs(video.currentTime - time) > 0.01) video.currentTime = time;
  else if (!video.seeking) return;
  await untilEvent(video, "seeked", signal);
}

function untilEvent(target: EventTarget, type: string, signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    target.addEventListener(
      type,
      () => {
        signal.removeEventListener("abort", abort);
        resolve();
      },
      { once: true, signal },
    );
  });
}

/**
 * Says when the video stands still and when it moves again. Events alone aren't enough: a video that
 * waits for data can call itself playing.
 */
function watchClock(
  video: HTMLVideoElement,
  { stands, moves }: { stands: () => void; moves: () => void },
) {
  let time = video.currentTime;
  let movedAt = performance.now();
  let isStanding = false;
  function stand() {
    if (isStanding) return;
    isStanding = true;
    // It has moved since the last look, and that must not count as moving again.
    time = video.currentTime;
    stands();
  }
  function look() {
    if (video.currentTime !== time) {
      time = video.currentTime;
      movedAt = performance.now();
      if (!isStanding) return;
      isStanding = false;
      moves();
    } else if (performance.now() - movedAt > LONGEST_PAUSE) {
      stand();
    }
  }
  const timer = window.setInterval(look, LOOK_EVERY);
  video.addEventListener("waiting", stand);
  return {
    stand,
    stop() {
      window.clearInterval(timer);
      video.removeEventListener("waiting", stand);
    },
  };
}
