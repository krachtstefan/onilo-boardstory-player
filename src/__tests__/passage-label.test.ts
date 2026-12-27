import { expect, test } from "vite-plus/test";
import { passageLabel } from "../passage-label";

const sections = [
  { start: 0 },
  { start: 10, title: "Licht aus!" },
  { start: 20 },
  { start: 30.25 },
  { start: 31, title: "Gute Nacht" },
];
const story = { sections, duration: 40 };
const label = (start: number, end: number) => passageLabel({ start, end }, story);

test("names the whole story, with and without sections", () => {
  expect(label(0, 40)).toBe("Ganze Geschichte");
  expect(label(0.5, 39.5)).toBe("Ganze Geschichte");
  expect(passageLabel({ start: 0, end: 40 }, { sections: [], duration: 40 })).toBe(
    "Ganze Geschichte",
  );
});

test("names one section, with its title if it has one", () => {
  expect(label(20, 30.25)).toBe("Abschnitt 3");
  expect(label(10, 20)).toBe("Abschnitt 2: Licht aus!");
  expect(label(0, 10)).toBe("Abschnitt 1");
  expect(label(31, 40)).toBe("Abschnitt 5: Gute Nacht");
});

test("names a range of sections without their titles", () => {
  expect(label(10, 31)).toBe("Abschnitte 2–4");
  expect(label(20, 40)).toBe("Abschnitte 3–5");
});

test("half a second beside a cue point still counts, more doesn't", () => {
  expect(label(9.5, 20.5)).toBe("Abschnitt 2: Licht aus!");
  expect(label(10.5, 19.5)).toBe("Abschnitt 2: Licht aus!");
  expect(label(9.49, 20)).toBe("0:09–0:20");
  expect(label(10, 20.51)).toBe("0:10–0:20");
  // 2.87 − 2.37 is a hair more than 0.5 in floating point.
  expect(
    passageLabel(
      { start: 2.87, end: 10 },
      { sections: [{ start: 0 }, { start: 2.37 }], duration: 10 },
    ),
  ).toBe("Abschnitt 2");
});

test("between two cue points close together, the nearest one wins", () => {
  // 30.6 is 0.35 seconds after the fourth section and 0.4 before the fifth.
  expect(label(20, 30.6)).toBe("Abschnitt 3");
  expect(label(20, 30.7)).toBe("Abschnitte 3–4");
  expect(label(30.7, 40)).toBe("Abschnitt 5: Gute Nacht");
});

test("anything else gets its times", () => {
  expect(label(33, 38.9)).toBe("0:33–0:38");
  expect(label(12, 20)).toBe("0:12–0:20");
  expect(passageLabel({ start: 65, end: 130 }, { sections: [], duration: 200 })).toBe("1:05–2:10");
  // Both ends count as on the same cue point, so no section is covered.
  expect(label(19.6, 20.4)).toBe("0:19–0:20");
});
