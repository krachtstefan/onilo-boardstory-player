import { expect, test } from "vite-plus/test";
import { passageDuration } from "./use-passage-playback";

test("a recording made at 0.75× lasts longer than its stretch of the story", () => {
  expect(passageDuration({ start: 60, end: 90, speed: 1 })).toBe(30);
  expect(passageDuration({ start: 60, end: 90, speed: 0.75 })).toBe(40);
});
