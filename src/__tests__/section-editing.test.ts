import { describe, expect, test } from "vite-plus/test";
import {
  type EditableSection,
  addSection,
  moveSection,
  refusalAt,
  removeSection,
  renameSection,
  timeRange,
} from "../section-editing";
import { type Section, positionAt } from "../sections";

/** Uses the letters a, b, c… as ids. */
const story = (...sections: Section[]): EditableSection[] =>
  sections.map((section, index) => ({ ...section, id: String.fromCodePoint(97 + index) }));

const withoutIds = (sections: readonly EditableSection[]) =>
  sections.map(({ start, title }) => (title ? { start, title } : { start }));

const starts = (sections: readonly EditableSection[]) => sections.map(({ start }) => start);

const chapters = story(
  { start: 0 },
  { start: 10, title: "Willkommen!" },
  { start: 20 },
  { start: 30, title: "Danke!" },
);

describe("adding a section", () => {
  test("the first one divides the story in two", () => {
    expect(withoutIds(addSection([], 12.5, 40))).toEqual([{ start: 0 }, { start: 12.5 }]);
  });

  test("goes between its neighbors, and later sections count one up", () => {
    const sections = addSection(chapters, 15, 40);
    expect(withoutIds(sections)).toEqual([
      { start: 0 },
      { start: 10, title: "Willkommen!" },
      { start: 15 },
      { start: 20 },
      { start: 30, title: "Danke!" },
    ]);
    expect(positionAt(chapters, 25, 40).index + 1).toBe(3);
    expect(positionAt(sections, 25, 40).index + 1).toBe(4);
    expect(positionAt(sections, 16, 40).chapter.title).toBe("Willkommen!");
  });

  test("gives every section its own id and keeps the existing ones", () => {
    const sections = addSection(addSection([], 10, 40), 20, 40);
    expect(new Set(sections.map(({ id }) => id)).size).toBe(3);
    expect(addSection(chapters, 15, 40).map(({ id }) => id)).toEqual(
      expect.arrayContaining(["a", "b", "c", "d"]),
    );
  });

  test.each([0.5, 9.5, 10.5, 39.5])("is possible at %s seconds", (at) => {
    expect(refusalAt(chapters, at, 40)).toBeUndefined();
    expect(starts(addSection(chapters, at, 40))).toContain(at);
  });

  test.each([
    [0, "tooClose"],
    [0.49, "tooClose"],
    [9.51, "tooClose"],
    [10, "tooClose"],
    [10.49, "tooClose"],
    [39.51, "tooLate"],
    [40, "tooLate"],
  ])("changes nothing at %s seconds, which is %s", (at, refusal) => {
    expect(refusalAt(chapters, at, 40)).toBe(refusal);
    expect(addSection(chapters, at, 40)).toBe(chapters);
  });

  test("a story without sections still has a beginning to keep away from", () => {
    expect(refusalAt([], 0.3, 40)).toBe("tooClose");
    expect(addSection([], 0.3, 40)).toEqual([]);
  });

  test("half a second is enough at every hundredth, whatever floating point makes of it", () => {
    for (let hundredth = 50; hundredth < 3000; hundredth += 1) {
      const sections = story({ start: 0 }, { start: hundredth / 100 });
      const after = (hundredth + 50) / 100;
      expect(refusalAt(sections, after, 100), `${after}`).toBeUndefined();
      expect(refusalAt(sections, (hundredth + 49) / 100, 100), `${after}`).toBe("tooClose");
      expect(refusalAt([], hundredth / 100, after), `${after}`).toBeUndefined();
    }
  });
});

describe("correcting a time", () => {
  test("moves the section and keeps its title and id", () => {
    expect(moveSection(chapters, "b", 11.25, 40)).toEqual([
      { id: "a", start: 0 },
      { id: "b", start: 11.25, title: "Willkommen!" },
      { id: "c", start: 20 },
      { id: "d", start: 30, title: "Danke!" },
    ]);
  });

  test("stays between the neighbors, so rows never change places", () => {
    expect(timeRange(chapters, 1, 40)).toEqual({ from: 0.5, to: 19.5 });
    expect(starts(moveSection(chapters, "b", 19.5, 40))).toEqual([0, 19.5, 20, 30]);
    expect(moveSection(chapters, "b", 19.51, 40)).toBe(chapters);
    expect(moveSection(chapters, "b", 25, 40)).toBe(chapters);
    expect(moveSection(chapters, "b", 0.49, 40)).toBe(chapters);
  });

  test("the last section ends half a second before the video", () => {
    expect(timeRange(chapters, 3, 40.004)).toEqual({ from: 20.5, to: 39.5 });
    expect(moveSection(chapters, "d", 39.51, 40.004)).toBe(chapters);
  });

  test("the first section stays at the beginning", () => {
    expect(moveSection(chapters, "a", 5, 40)).toBe(chapters);
  });

  test("a section that is gone changes nothing", () => {
    expect(moveSection(chapters, "x", 5, 40)).toBe(chapters);
  });

  test("the range rounds inwards when starts are finer than the field", () => {
    const fine = story({ start: 0 }, { start: 10.123 }, { start: 15 }, { start: 20.456 });
    expect(timeRange(fine, 2, 40)).toEqual({ from: 10.63, to: 19.95 });
    expect(starts(moveSection(fine, "c", 10.63, 40))[2]).toBe(10.63);
    expect(starts(moveSection(fine, "c", 19.95, 40))[2]).toBe(19.95);
    expect(moveSection(fine, "c", 10.62, 40)).toBe(fine);
    expect(moveSection(fine, "c", 19.96, 40)).toBe(fine);
  });

  test("confirming the time on screen keeps the finer start", () => {
    const fine = story({ start: 0 }, { start: 47.5167 });
    expect(moveSection(fine, "b", 47.52, 100)).toBe(fine);
  });

  test("the range always holds the time on screen, even between two tight neighbors", () => {
    const tight = story({ start: 0 }, { start: 10.005 }, { start: 10.507 }, { start: 11.008 });
    expect(timeRange(tight, 2, 40)).toEqual({ from: 10.51, to: 10.51 });
  });

  test("accepts every hundredth at least half a second from both neighbors", () => {
    const fine = story({ start: 0 }, { start: 7.0333 }, { start: 8 }, { start: 9.0667 });
    // 7.0333 + 0.5 and 9.0667 - 0.5, rounded inwards.
    for (let hundredth = 754; hundredth <= 856; hundredth += 1) {
      const start = hundredth / 100;
      expect(starts(moveSection(fine, "c", start, 40))[2]).toBe(start);
    }
  });
});

describe("naming a section", () => {
  test("a title starts a chapter that lasts until the next title", () => {
    const sections = renameSection(chapters, "c", "  Treibhauseffekt ");
    expect(sections[2]).toEqual({ id: "c", start: 20, title: "Treibhauseffekt" });
    expect(positionAt(sections, 25, 40).chapter).toEqual({
      title: "Treibhauseffekt",
      start: 20,
      end: 30,
    });
  });

  test("an empty title makes the section part of the chapter before", () => {
    const sections = renameSection(chapters, "d", " ");
    expect(sections[3]).toEqual({ id: "d", start: 30 });
    expect(positionAt(sections, 35, 40).chapter.title).toBe("Willkommen!");
  });

  test("the first section can have a title", () => {
    expect(renameSection(chapters, "a", "Los geht’s")[0]).toEqual({
      id: "a",
      start: 0,
      title: "Los geht’s",
    });
  });

  test("the same title changes nothing", () => {
    expect(renameSection(chapters, "b", "Willkommen! ")).toBe(chapters);
    expect(renameSection(chapters, "c", "")).toBe(chapters);
  });
});

describe("removing a section", () => {
  test("joins it to the one before, and later sections count one down", () => {
    const sections = removeSection(chapters, "b");
    expect(withoutIds(sections)).toEqual([
      { start: 0 },
      { start: 20 },
      { start: 30, title: "Danke!" },
    ]);
    expect(positionAt(sections, 15, 40)).toMatchObject({ index: 0, chapter: { start: 0 } });
    expect(positionAt(sections, 35, 40).index + 1).toBe(3);
  });

  test("the first section stays", () => {
    expect(removeSection(chapters, "a")).toBe(chapters);
  });

  test("without the last other section the story has none, not even the first one's title", () => {
    expect(removeSection(story({ start: 0, title: "Anfang" }, { start: 10 }), "b")).toEqual([]);
  });
});
