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
  video.playbackRate = 0.75;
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

test("a voice that starts late is never interrupted: the video slows down until it has caught up", async () => {
  await video.play();
  media.playTo(video, 13);
  media.playTo(voice, 3.8);
  await wait(100);
  expect(video.playbackRate).toBeCloseTo(0.6);
  media.playTo(voice, 3.95);
  await wait(100);
  expect(video.playbackRate).toBeCloseTo(0.6);
  media.playTo(voice, 3.98);
  await wait(100);
  expect(video.playbackRate).toBe(0.75);
  expect(voice.currentTime).toBeCloseTo(3.98);
});

test("the video speeds up if the voice is ahead", async () => {
  await video.play();
  media.playTo(video, 13);
  media.playTo(voice, 4.2);
  await wait(100);
  expect(video.playbackRate).toBeCloseTo(0.9);
  expect(voice.currentTime).toBeCloseTo(4.2);
});

test.each([
  ["a pause", () => video.pause()],
  ["the end of the review", () => stop()],
])("%s gives the video its own speed back", async (_, end) => {
  await video.play();
  media.playTo(video, 13);
  media.playTo(voice, 3.8);
  await wait(100);
  expect(video.playbackRate).toBeCloseTo(0.6);
  end();
  await wait(10);
  expect(video.playbackRate).toBe(0.75);
});

test("a voice that is more than half a second off jumps, and then has a second to settle", async () => {
  await video.play();
  media.playTo(video, 13);
  media.playTo(voice, 3.4);
  await wait(100);
  expect(voice.currentTime).toBeCloseTo(4);
  media.playTo(voice, 3.4);
  await wait(500);
  expect(voice.currentTime).toBeCloseTo(3.4);
  await wait(600);
  expect(voice.currentTime).toBeCloseTo(4);
});

test("buffering preserves the next word, then the video lets the voice catch up", async () => {
  await video.play();
  media.playTo(video, 13);
  media.playTo(voice, 3.8);
  await wait(100);
  const loading = vi.spyOn(video, "readyState", "get").mockReturnValue(2);
  video.dispatchEvent(new Event("waiting"));
  await wait(1000);
  expect(voice.paused).toBe(true);
  expect(voice.currentTime).toBe(3.8);
  loading.mockRestore();
  await wait(100);
  expect(voice.paused).toBe(false);
  expect(voice.currentTime).toBe(3.8);
  expect(video.playbackRate).toBeCloseTo(0.6);
});

test("a voice that ends a little before the video doesn't start again", async () => {
  await video.play();
  media.file.duration = 19.95;
  media.playTo(voice, 19.95);
  video.currentTime = 25;
  await wait(200);
  expect(voice.paused).toBe(true);
});
