import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { fakeMedia } from "../test/fake-media";
import { playAlong } from "./voice";

let media: ReturnType<typeof fakeMedia>;
let video: HTMLVideoElement;
let voice: HTMLAudioElement;
let stop: () => void;

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(async () => {
  vi.useFakeTimers();
  media = fakeMedia();
  video = document.createElement("video");
  voice = document.createElement("audio");
  video.src = "/story.mp4";
  voice.src = "/voice.webm";
  await wait(10);
  video.currentTime = 10;
  stop = playAlong(video, voice, { start: 10, end: 25, speed: 0.75 });
  await wait(10);
});

afterEach(() => {
  stop();
  media.restore();
  vi.useRealTimers();
});

test("the voice starts and stops with the video", async () => {
  expect(voice.paused).toBe(true);
  await video.play();
  expect(voice.paused).toBe(false);
  video.pause();
  await wait(10);
  expect(voice.paused).toBe(true);
});

test("a seek takes the voice along, counted in recording time", async () => {
  video.currentTime = 17.5;
  await wait(10);
  expect(voice.currentTime).toBeCloseTo(10);
});

test("the voice is only corrected when it is more than a tenth of a second off", async () => {
  await video.play();
  await wait(1100);
  media.playTo(video, 13);
  media.playTo(voice, 3.95);
  await wait(100);
  expect(voice.currentTime).toBeCloseTo(3.95);
  media.playTo(voice, 3.8);
  await wait(100);
  expect(voice.currentTime).toBeCloseTo(4);
});

test("corrections leave the voice a second to settle", async () => {
  await video.play();
  await wait(1100);
  media.playTo(video, 13);
  await wait(100);
  expect(voice.currentTime).toBeCloseTo(4);
  media.playTo(voice, 3.5);
  await wait(500);
  expect(voice.currentTime).toBeCloseTo(3.5);
  await wait(600);
  expect(voice.currentTime).toBeCloseTo(4);
});

test("while the video loads, the voice waits", async () => {
  await video.play();
  const loading = vi.spyOn(video, "readyState", "get").mockReturnValue(2);
  video.dispatchEvent(new Event("waiting"));
  expect(voice.paused).toBe(true);
  loading.mockRestore();
  await wait(100);
  expect(voice.paused).toBe(false);
});

test("a voice that ends a little before the video doesn't start again", async () => {
  await video.play();
  media.file.duration = 19.95;
  media.playTo(voice, 19.95);
  video.currentTime = 25;
  await wait(200);
  expect(voice.paused).toBe(true);
});
