import { expect, test } from "vite-plus/test";
import { formatPreciseTime, formatTime, parseTime, spokenTime } from "../format-time";

test("formats positions the way the timeline shows them", () => {
  expect([0, 5.9, 65, 948].map(formatTime)).toEqual(["0:00", "0:05", "1:05", "15:48"]);
});

test("speaks German singular and plural and drops empty units", () => {
  expect(spokenTime(0)).toBe("0 Sekunden");
  expect(spokenTime(61)).toBe("1 Minute 1 Sekunde");
  expect(spokenTime(120)).toBe("2 Minuten");
});

test("shows hundredths with a decimal comma where teachers correct a time", () => {
  expect([0, 47.52, 65.5, 948.005, 59.999, 4530].map(formatPreciseTime)).toEqual([
    "0:00,00",
    "0:47,52",
    "1:05,50",
    "15:48,01",
    "1:00,00",
    "75:30,00",
  ]);
});

test.each([
  ["0:47,52", 47.52],
  ["0:47.52", 47.52],
  [" 1:05,5 ", 65.5],
  ["1:05", 65],
  ["01:05,00", 65],
  ["47,52", 47.52],
  ["90", 90],
  ["75:30,00", 4530],
  ["0:47,524", 47.52],
  ["0:47,526", 47.53],
])("reads the typed time “%s”", (text, seconds) => {
  expect(parseTime(text)).toBe(seconds);
});

test.each(["", "abc", "0:60", "1:75,00", "-1", "0:47,", ":30", "1:2:3", "1e2", "0:47,5x", "4 7"])(
  "doesn't take “%s” for a time",
  (text) => {
    expect(parseTime(text)).toBeUndefined();
  },
);

test("every hundredth survives the way into the field and back", () => {
  for (let hundredth = 0; hundredth < 20_000; hundredth += 1) {
    const seconds = hundredth / 100;
    expect(parseTime(formatPreciseTime(seconds))).toBe(seconds);
  }
});
