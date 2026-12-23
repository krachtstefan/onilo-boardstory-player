import { expect, test } from "vite-plus/test";
import { formatTime, spokenTime } from "./format-time";

test("formats positions the way the timeline shows them", () => {
  expect([0, 5.9, 65, 948].map(formatTime)).toEqual(["0:00", "0:05", "1:05", "15:48"]);
});

test("speaks German singular and plural and drops empty units", () => {
  expect(spokenTime(0)).toBe("0 Sekunden");
  expect(spokenTime(61)).toBe("1 Minute 1 Sekunde");
  expect(spokenTime(120)).toBe("2 Minuten");
});
