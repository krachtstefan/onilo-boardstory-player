import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { fakeMedia } from "@/test/fake-media";
import { fakeMicrophone } from "@/test/fake-microphone";
import type { AttemptEvent } from "../attempt";
import { countDown } from "../countdown";
import { startTake } from "../take";

vi.mock("../countdown", { spy: true });

let media: ReturnType<typeof fakeMedia>;
let microphone: ReturnType<typeof fakeMicrophone>;
let video: HTMLVideoElement;
let events: AttemptEvent[];
let levels: number[];
let running: ReturnType<typeof startTake> | undefined;

beforeEach(async () => {
  vi.useFakeTimers();
  // Most takes here start at once.
  vi.mocked(countDown).mockResolvedValue();
  media = fakeMedia({ ticks: true });
  microphone = fakeMicrophone();
  events = [];
  levels = [];
  video = document.createElement("video");
  video.src = "/story.mp4";
  await vi.advanceTimersByTimeAsync(10);
  video.currentTime = 10;
  await vi.advanceTimersByTimeAsync(10);
});

afterEach(() => {
  running?.release();
  hide(false);
  microphone.restore();
  media.restore();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function hide(hidden: boolean) {
  if (hidden) Object.defineProperty(document, "hidden", { configurable: true, value: true });
  else Reflect.deleteProperty(document, "hidden");
  document.dispatchEvent(new Event("visibilitychange"));
}

function start({ from = 10, speed = 1 }: { from?: number; speed?: 1 | 0.75 } = {}) {
  running = startTake({
    id: "a",
    start: from,
    speed,
    video,
    send: (event) => events.push(event),
    onLevel: (level) => levels.push(level),
  });
  return running;
}

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const types = () => events.map(({ type }) => type);

/** What came out of the take, if it has. */
function result() {
  const last = events.at(-1);
  return last?.type === "finished" ? last.take : undefined;
}

test("a take is ready once the video plays and the recorder runs", async () => {
  const answer = microphone.holdBack();
  start({ speed: 0.75 });
  await wait(60_000);
  expect(video.paused).toBe(true);
  expect(events).toEqual([]);
  answer();
  await wait(10);
  expect(video.paused).toBe(false);
  expect(video.playbackRate).toBe(0.75);
  expect(types()).toEqual(["ready"]);
});

test("the story waits for a microphone that needs a moment", async () => {
  const arrives = microphone.holdSound();
  start();
  await wait(3000);
  expect(video.paused).toBe(true);
  expect(events).toEqual([]);
  arrives();
  await wait(10);
  expect(video.paused).toBe(false);
  expect(types()).toEqual(["ready"]);
});

describe("the countdown", () => {
  beforeEach(() => void vi.mocked(countDown).mockReset());
  const counting = [3, 2, 1].map((count) => ({ type: "counting", count }));

  test("shows 3, 2 and 1 once the microphone sends sound, and only then does the story play", async () => {
    const arrives = microphone.holdSound();
    start();
    await wait(3000);
    expect(events).toEqual([]);
    arrives();
    await wait(10);
    expect(events).toEqual(counting.slice(0, 1));
    await wait(1000);
    expect(events).toEqual(counting.slice(0, 2));
    await wait(1900);
    expect(events).toEqual(counting);
    expect(video.paused).toBe(true);
    expect(video.currentTime).toBe(10);
    expect(microphone.recorders.at(-1)?.state).toBe("inactive");
    await wait(100);
    expect(video.paused).toBe(false);
    expect(events).toEqual([...counting, { type: "ready" }]);
  });

  test("doesn't use up the five seconds for the start", async () => {
    const arrives = microphone.holdSound();
    media.getStuck(video);
    start();
    await wait(4000);
    arrives();
    await wait(3000);
    await wait(990);
    expect(events).toEqual(counting);
    await wait(10);
    expect(events).toEqual([...counting, { type: "failed", problem: "failed" }]);
    await wait(10);
    expect(vi.getTimerCount()).toBe(0);
  });

  test("a seek that finishes after the deadline never enters the countdown", async () => {
    vi.spyOn(video, "seeking", "get").mockReturnValue(true);
    start();
    await wait(100);
    // The seek completion runs before Chrome delivers the due timeout.
    vi.spyOn(performance, "now").mockReturnValue(performance.now() + 5000);
    video.dispatchEvent(new Event("seeked"));
    await wait(0);
    expect(events).toEqual([{ type: "failed", problem: "failed" }]);
    expect(video.paused).toBe(true);
    expect(microphone.live()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  test.each([
    ["cancelled", () => running?.release(), []],
    ["the child switches tabs", () => hide(true), [{ type: "cancel" }]],
    [
      "the microphone is pulled out",
      () => microphone.unplug(),
      [{ type: "failed", problem: "missing" }],
    ],
  ])("stops when %s", async (_, end, told) => {
    start();
    await wait(1500);
    end();
    await wait(10_000);
    expect(events).toEqual([...counting.slice(0, 2), ...told]);
    expect(microphone.live()).toBe(0);
    expect(video.paused).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});

test("a microphone that sends nothing for five seconds counts as busy", async () => {
  microphone.holdSound();
  start();
  await wait(5000);
  expect(events).toEqual([{ type: "failed", problem: "busy" }]);
  expect(microphone.live()).toBe(0);
  expect(video.paused).toBe(true);
});

test("the first frame has five seconds from microphone access, including warm-up", async () => {
  const arrives = microphone.holdSound();
  const close = vi.spyOn(AudioContext.prototype, "close");
  media.getStuck(video);
  start();
  await wait(3000);
  arrives();
  await wait(1999);
  expect(events).toEqual([]);
  expect(microphone.live()).toBe(1);
  await wait(1);
  expect(events).toEqual([{ type: "failed", problem: "failed" }]);
  expect(microphone.live()).toBe(0);
  expect(close).toHaveBeenCalledOnce();
  await wait(60_000);
  expect(video.paused).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

test("seeking to the start is part of the five seconds", async () => {
  vi.spyOn(video, "seeking", "get").mockReturnValue(true);
  start();
  await wait(5000);
  expect(events).toEqual([{ type: "failed", problem: "failed" }]);
  video.dispatchEvent(new Event("seeked"));
  await wait(10);
  expect(video.paused).toBe(true);
  expect(microphone.live()).toBe(0);
});

test("waiting before recorder start neither announces a paused take nor extends startup", async () => {
  let arrives: (() => void) | undefined;
  video.addEventListener("playing", () => {
    arrives = microphone.holdSound();
  });
  start();
  await wait(2000);
  media.playTo(video, 12);
  media.getStuck(video);
  video.dispatchEvent(new Event("waiting"));
  arrives?.();
  await wait(2999);
  expect(microphone.recorders.at(-1)?.state).toBe("paused");
  expect(events).toEqual([]);
  await wait(1);
  expect(events).toEqual([{ type: "failed", problem: "failed" }]);
  expect(microphone.live()).toBe(0);
  await wait(60_000);
  expect(vi.getTimerCount()).toBe(0);
});

test("movement after waiting still needs the actual recorder's start event", async () => {
  let arrives: (() => void) | undefined;
  video.addEventListener("playing", () => {
    arrives = microphone.holdSound();
  });
  start();
  await wait(10);
  video.dispatchEvent(new Event("waiting"));
  await wait(100);
  expect(events).toEqual([]);
  arrives?.();
  await wait(100);
  expect(types()).toEqual(["ready"]);
});

test("a late recorder discards its audio and retries from the same words", async () => {
  let releaseSound: (() => void) | undefined;
  video.addEventListener(
    "playing",
    () => {
      releaseSound = microphone.holdSound();
    },
    { once: true },
  );
  const take = start();
  await wait(660);
  media.playTo(video, 10.66);
  releaseSound?.();
  await wait(10);
  expect(video.currentTime).toBeCloseTo(10);
  expect(types()).toEqual(["ready"]);
  await wait(2000);
  media.playTo(video, 12);
  take.stop();
  await wait(10);
  expect(result()?.passage).toEqual({ start: 10, end: 12, speed: 1 });
  expect(await result()?.audio.text()).toMatch(/^voice for 20\d\d ms$/);
});

test.each([0.15, 0.25])(
  "a microphone whose sound arrives %s seconds late still records on the first try",
  async (late) => {
    let releaseSound: (() => void) | undefined;
    video.addEventListener("playing", () => {
      releaseSound = microphone.holdSound();
    });
    start();
    await wait(late * 1000);
    media.playTo(video, 10 + late);
    releaseSound?.();
    await wait(10);
    expect(types()).toEqual(["ready"]);
    expect(video.currentTime).toBeCloseTo(10 + late);
  },
);

test("a busy computer that starts a little late twice still records", async () => {
  video.addEventListener("playing", () => media.playTo(video, 10.2));
  start();
  await wait(100);
  expect(types()).toEqual(["ready"]);
});

test("missing the opening twice releases the microphone instead of saving a partial take", async () => {
  video.addEventListener("playing", () => media.playTo(video, 10.66));
  start();
  await wait(100);
  expect(events).toEqual([{ type: "failed", problem: "failed" }]);
  expect(microphone.live()).toBe(0);
  expect(video.paused).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

test("cancelling during warm-up stops the probe and its timeout immediately", async () => {
  microphone.holdSound();
  const take = start();
  await wait(10);
  expect(microphone.live()).toBe(1);
  take.release();
  await wait(10);
  expect(microphone.live()).toBe(0);
  expect(microphone.recorders[0]?.state).toBe("inactive");
  expect(vi.getTimerCount()).toBe(0);
  expect(events).toEqual([]);
});

test("a take that starts elsewhere waits for the video to get there", async () => {
  start({ from: 0 });
  await wait(10);
  expect(video.currentTime).toBeCloseTo(0);
  expect(types()).toEqual(["ready"]);
});

test("stop keeps the passage, the sound and its levels, and closes the microphone", async () => {
  const take = start({ speed: 0.75 });
  await wait(10);
  await wait(4000);
  media.playTo(video, 13);
  take.stop();
  expect(video.paused).toBe(true);
  await wait(10);
  expect(types()).toEqual(["ready", "stop", "finished"]);
  expect(result()).toMatchObject({
    id: "a",
    passage: { start: 10, end: 13, speed: 0.75 },
    storyDuration: video.duration,
    silent: false,
  });
  expect(result()?.audio.type).toBe("audio/webm;codecs=opus");
  expect(result()?.levels).toHaveLength(60);
  expect(Math.min(...(result()?.levels ?? [0]))).toBeGreaterThan(0.5);
  expect(levels.length).toBeGreaterThanOrEqual(39);
  expect(microphone.live()).toBe(0);
});

test("the end of the story ends the take", async () => {
  start();
  await wait(10);
  media.playTo(video, 40);
  await wait(10);
  expect(types()).toEqual(["ready", "stop", "finished"]);
  expect(result()?.passage.end).toBe(40);
});

test("the end of the story releases the microphone even if the recorder never starts", async () => {
  // The probe succeeds but the actual recorder never gets any sound.
  video.addEventListener("playing", () => microphone.holdSound());
  start();
  await wait(1000);
  media.playTo(video, 40);
  await wait(10);
  expect(events).toEqual([{ type: "failed", problem: "failed" }]);
  expect(microphone.live()).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});

test.each([
  ["NotAllowedError", "blocked"],
  ["SecurityError", "blocked"],
  ["NotFoundError", "missing"],
  ["OverconstrainedError", "missing"],
  ["NotReadableError", "busy"],
  ["AbortError", "busy"],
  ["TypeError", "failed"],
])("%s from the browser means %s", async (name, problem) => {
  microphone.refusal = name;
  start();
  await wait(10);
  expect(events).toEqual([{ type: "failed", problem }]);
  expect(video.paused).toBe(true);
});

test("a page without access to microphones says that the take couldn't start", async () => {
  microphone.restore();
  start();
  await wait(10);
  expect(events).toEqual([{ type: "failed", problem: "failed" }]);
});

test("a video that doesn't play closes the microphone again", async () => {
  vi.spyOn(video, "play").mockRejectedValue(new DOMException("No", "NotAllowedError"));
  start();
  await wait(10);
  expect(events).toEqual([{ type: "failed", problem: "failed" }]);
  expect(microphone.live()).toBe(0);
});

test("a video error while seeking to the start releases the microphone", async () => {
  vi.spyOn(video, "seeking", "get").mockReturnValue(true);
  const close = vi.spyOn(AudioContext.prototype, "close");
  start();
  await wait(10);
  expect(microphone.live()).toBe(1);
  video.dispatchEvent(new Event("error"));
  expect(events).toEqual([{ type: "failed", problem: "failed" }]);
  expect(microphone.live()).toBe(0);
  expect(close).toHaveBeenCalledOnce();
});

test("a recorder that stops before the first frame fails the start", async () => {
  media.getStuck(video);
  start();
  await wait(10);
  microphone.recorders.at(-1)?.stop();
  await wait(10);
  expect(events).toEqual([{ type: "failed", problem: "missing" }]);
  expect(microphone.live()).toBe(0);
  expect(video.paused).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

test("a recorder that doesn't start closes the microphone again", async () => {
  vi.spyOn(MediaRecorder.prototype, "start").mockImplementation(() => {
    throw new DOMException("No", "NotSupportedError");
  });
  start();
  await wait(1000);
  expect(events).toEqual([{ type: "failed", problem: "failed" }]);
  expect(microphone.live()).toBe(0);
  expect(video.paused).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

test("a cancelled take closes a microphone that opens later", async () => {
  const answer = microphone.holdBack();
  start().release();
  answer();
  await wait(10);
  expect(microphone.live()).toBe(0);
  expect(video.paused).toBe(true);
  expect(events).toEqual([]);
});

test("switching tabs before the take runs cancels it", async () => {
  const answer = microphone.holdBack();
  start();
  hide(true);
  expect(events).toEqual([{ type: "cancel" }]);
  answer();
  await wait(10);
  expect(events).toEqual([{ type: "cancel" }]);
  expect(microphone.live()).toBe(0);
  expect(video.paused).toBe(true);
});

test("switching tabs during the permission check never opens a microphone in the background", async () => {
  hide(true);
  start();
  await wait(10);
  expect(events).toEqual([{ type: "cancel" }]);
  expect(microphone.questions).toBe(0);
  expect(video.paused).toBe(true);
});

test("a microphone pulled out before the take runs is missing", async () => {
  vi.spyOn(video, "play").mockReturnValue(new Promise(() => {}));
  start();
  await wait(10);
  microphone.unplug();
  expect(events).toEqual([{ type: "failed", problem: "missing" }]);
});

test("while the video loads, the sound waits too", async () => {
  const take = start();
  await wait(10);
  await wait(2000);
  media.playTo(video, 12);
  video.dispatchEvent(new Event("waiting"));
  const measured = levels.length;
  const arrives = media.getStuck(video);
  await wait(4900);
  expect(types()).toEqual(["ready"]);
  expect(levels).toHaveLength(measured);
  arrives();
  await wait(3000);
  media.playTo(video, 15);
  take.stop();
  await wait(10);
  expect(await result()?.audio.text()).toMatch(/^voice for (49|50)\d\d ms$/);
});

test("five seconds of loading end the take where the video stopped", async () => {
  start();
  await wait(10);
  media.playTo(video, 12);
  media.getStuck(video);
  video.dispatchEvent(new Event("waiting"));
  await wait(5000);
  expect(events[1]).toEqual({ type: "interrupted", reason: "stalled" });
  await wait(10);
  expect(result()?.passage.end).toBe(12);
});

test("a video that stands still without saying so counts as loading", async () => {
  start();
  await wait(1000);
  media.playTo(video, 11);
  media.getStuck(video);
  await wait(300);
  expect(microphone.recorders.at(-1)?.state).toBe("paused");
  await wait(5000);
  expect(events[1]).toEqual({ type: "interrupted", reason: "stalled" });
});

test("a take isn't ready before the video moves, and the voice before that is left out", async () => {
  const arrives = media.getStuck(video);
  const take = start();
  await wait(3000);
  expect(events).toEqual([]);
  expect(microphone.recorders.at(-1)?.state).toBe("paused");
  arrives();
  await wait(1000);
  expect(types()).toEqual(["ready"]);
  media.playTo(video, 11);
  take.stop();
  await wait(10);
  expect(await result()?.audio.text()).toMatch(/^voice for (9[5-9]\d|10\d\d) ms$/);
});

test("a video that breaks ends the take", async () => {
  start();
  await wait(10);
  video.dispatchEvent(new Event("error"));
  expect(events[1]).toEqual({ type: "interrupted", reason: "stalled" });
});

test("switching tabs, a pause by the browser and a lost microphone end the take", async () => {
  const interruptions = [
    ["hidden", () => hide(true)],
    ["paused", () => video.pause()],
    ["disconnected", () => microphone.unplug()],
  ] as const;
  for (const [reason, interrupt] of interruptions) {
    hide(false);
    events = [];
    start();
    // oxlint-disable-next-line no-await-in-loop
    await wait(10);
    interrupt();
    // oxlint-disable-next-line no-await-in-loop
    await wait(10);
    expect(events[1]).toEqual({ type: "interrupted", reason });
    expect(types()).toEqual(["ready", "interrupted", "finished"]);
    expect(microphone.live()).toBe(0);
  }
});

test("a recorder that stops by itself ends the take", async () => {
  start();
  await wait(10);
  microphone.recorders.at(-1)?.stop();
  await wait(10);
  expect(types()).toEqual(["ready", "interrupted", "finished"]);
});

test("a recorder that never finishes doesn't keep the child waiting", async () => {
  const take = start();
  await wait(10);
  vi.spyOn(MediaRecorder.prototype, "stop").mockImplementation(() => {});
  take.stop();
  await wait(2900);
  expect(types()).toEqual(["ready", "stop"]);
  await wait(200);
  expect(types()).toEqual(["ready", "stop", "finished"]);
  expect(result()?.audio.size).toBe(0);
  expect(microphone.live()).toBe(0);
});

test("a microphone without any signal is reported after five seconds, and again with sound", async () => {
  microphone.peak = 0;
  const take = start();
  await wait(10);
  await wait(4800);
  expect(types()).toEqual(["ready"]);
  await wait(300);
  expect(events.slice(1)).toEqual([{ type: "hearing", heard: false }]);
  microphone.peak = 0.001;
  await wait(100);
  expect(events.slice(2)).toEqual([{ type: "hearing", heard: true }]);
  take.stop();
  await wait(10);
  expect(result()?.silent).toBe(false);
});

test("a take without any signal at all is silent", async () => {
  microphone.peak = 0;
  const take = start();
  await wait(2010);
  take.stop();
  await wait(10);
  expect(result()?.silent).toBe(true);
});

test("a take that is thrown away stops everything and says nothing more", async () => {
  const take = start();
  await wait(10);
  take.release();
  await wait(6000);
  expect(types()).toEqual(["ready"]);
  expect(video.paused).toBe(true);
  expect(microphone.live()).toBe(0);
});
