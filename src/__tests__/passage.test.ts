import { expect, test } from "vite-plus/test";
import { elapsedAt, passageDuration, storyTimeAt } from "../passage";

test("a recording made at 0.75× lasts longer than its stretch of the story", () => {
  expect(passageDuration({ start: 60, end: 90, speed: 1 })).toBe(30);
  expect(passageDuration({ start: 60, end: 90, speed: 0.75 })).toBe(40);
});

test.each([1, 0.75] as const)("converts both ways and stays within the passage at %s×", (speed) => {
  const passage = { start: 60.5, end: 90.75, speed };
  const duration = passageDuration(passage);
  expect(elapsedAt(passage, 60)).toBe(0);
  expect(elapsedAt(passage, 91)).toBe(duration);
  expect(storyTimeAt(passage, -1)).toBe(60.5);
  expect(storyTimeAt(passage, duration + 1)).toBe(90.75);
  expect(storyTimeAt(passage, 20)).toBe(60.5 + 20 * speed);
  expect(elapsedAt(passage, storyTimeAt(passage, 17.3))).toBeCloseTo(17.3);
});

test.each([59, 60])("rejects an empty or reversed interval ending at %s", (end) => {
  expect(() => passageDuration({ start: 60, end, speed: 1 })).toThrow(RangeError);
});
