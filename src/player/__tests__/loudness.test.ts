import { expect, test } from "vite-plus/test";
import { barsOf, measure, watchSilence } from "../loudness";

const tone = (peak: number) =>
  Float32Array.from({ length: 480 }, (_, index) => peak * Math.sin((index * Math.PI) / 24));

test("a louder voice gives a higher bar, from 0 for a whisper of noise to 1", () => {
  const levels = [0, 0.001, 0.01, 0.1, 1].map((peak) => measure(tone(peak)).level);
  expect(levels[0]).toBe(0);
  expect(levels[1]).toBe(0);
  expect(levels[4]).toBe(1);
  expect(levels[2]).toBeGreaterThan(0.2);
  expect(levels[3]).toBeGreaterThan(levels[2] ?? 1);
});

test("the noise of a real microphone counts as a signal, a muted one doesn't", () => {
  expect(measure(tone(0.001)).heard).toBe(true);
  expect(measure(tone(0.00001)).heard).toBe(false);
  expect(measure(new Float32Array(480)).heard).toBe(false);
});

test("a microphone is silent after five seconds without any signal, and not a moment earlier", () => {
  const listen = watchSilence();
  const quiet = (seconds: number) =>
    Array.from({ length: seconds * 10 }, () => listen(false, 0.1)).at(-1);
  expect(quiet(4.9)).toBe(false);
  expect(quiet(0.2)).toBe(true);
  // Sound arrives.
  expect(listen(true, 0.1)).toBe(false);
  expect(quiet(4.9)).toBe(false);
  expect(quiet(0.2)).toBe(true);
});

test("a recording of any length gets the same number of bars", () => {
  expect(barsOf([], 4)).toEqual([0, 0, 0, 0]);
  expect(barsOf([0.25, 0.75], 4)).toEqual([0.25, 0.25, 0.75, 0.75]);
  expect(barsOf([0, 1, 0.5, 0.5, 1, 1, 0, 0], 4)).toEqual([0.5, 0.5, 1, 0]);
  expect(barsOf(Array.from({ length: 1234 }, () => 0.5))).toEqual(
    Array.from({ length: 60 }, () => 0.5),
  );
});
