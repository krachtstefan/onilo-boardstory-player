import { describe, expect, test } from "vite-plus/test";
import { type Section, chapterAt, nextStart, previousStart, sectionIndexAt } from "./sections";

const sections: Section[] = [
  { start: 0 },
  { start: 10, title: "Bald geht es los" },
  { start: 20 },
  { start: 30, title: "Die neue Klasse" },
];

describe("previousStart", () => {
  test("goes one section back before three seconds and repeats from three seconds on", () => {
    expect(previousStart(sections, 22.99)).toBe(10);
    expect(previousStart(sections, 23)).toBe(20);
    expect(previousStart(sections, 29)).toBe(20);
  });

  test("two quick presses reach the section before", () => {
    const first = previousStart(sections, 25);
    expect(first).toBe(20);
    expect(previousStart(sections, first ?? Number.NaN)).toBe(10);
  });

  test("returns to the beginning in the first section and stops there", () => {
    expect(previousStart(sections, 2)).toBe(0);
    expect(previousStart(sections, 0)).toBeNull();
  });
});

describe("nextStart", () => {
  test("moves on even when a seek lands just before its target", () => {
    expect(nextStart(sections, 9.5)).toBe(10);
    expect(nextStart(sections, 9.96)).toBe(20);
  });

  test("ends in the last section", () => {
    expect(nextStart(sections, 31)).toBeNull();
  });
});

describe("chapterAt", () => {
  test("keeps a title through untitled sections and restores it when seeking back", () => {
    expect(chapterAt(sections, 25, 40)).toEqual({ title: "Bald geht es los", start: 10, end: 30 });
    expect(chapterAt(sections, 35, 40)).toEqual({ title: "Die neue Klasse", start: 30, end: 40 });
    expect(chapterAt(sections, 12, 40).title).toBe("Bald geht es los");
  });

  test("has no title before the first titled section", () => {
    expect(chapterAt(sections, 5, 40)).toEqual({ title: undefined, start: 0, end: 10 });
  });
});

test("a story without sections offers no navigation", () => {
  expect(sectionIndexAt([], 12)).toBe(-1);
  expect(previousStart([], 12)).toBeNull();
  expect(nextStart([], 12)).toBeNull();
  expect(chapterAt([], 12, 40)).toEqual({ title: undefined, start: 0, end: 40 });
});
