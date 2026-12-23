import { describe, expect, test } from "vite-plus/test";
import { type Section, positionAt } from "./sections";

const sections: Section[] = [
  { start: 0 },
  { start: 10, title: "Bald geht es los" },
  { start: 20 },
  { start: 30, title: "Die neue Klasse" },
];

const at = (time: number) => positionAt(sections, time, 40);

describe("Zurück", () => {
  test("goes one section back before three seconds and repeats from three seconds on", () => {
    expect(at(22.99).previous).toEqual({ start: 10, number: 2 });
    expect(at(23).previous).toEqual({ start: 20, number: 3 });
    expect(at(29).previous?.start).toBe(20);
  });

  test("two quick presses reach the section before", () => {
    const first = at(25).previous?.start;
    expect(first).toBe(20);
    expect(at(first ?? Number.NaN).previous?.start).toBe(10);
  });

  test("returns to the beginning in the first section and stops there", () => {
    expect(at(2).previous?.start).toBe(0);
    expect(at(0).previous).toBeNull();
  });
});

describe("Vor", () => {
  test("moves on even when a seek lands just before its target", () => {
    expect(at(9.5).next?.start).toBe(10);
    expect(at(9.96).next).toEqual({ start: 20, number: 3 });
    expect(at(9.96).index).toBe(1);
    expect(at(9.96).chapter.title).toBe("Bald geht es los");
  });

  test("ends in the last section", () => {
    expect(at(31).next).toBeNull();
  });
});

describe("chapter boundaries", () => {
  test("keeps a title through untitled sections and restores it when seeking back", () => {
    expect(at(25).chapter).toEqual({ title: "Bald geht es los", start: 10, end: 30 });
    expect(at(35).chapter).toEqual({ title: "Die neue Klasse", start: 30, end: 40 });
    expect(at(12).chapter.title).toBe("Bald geht es los");
  });

  test("has no title before the first titled section", () => {
    expect(at(5).chapter).toEqual({ title: undefined, start: 0, end: 10 });
  });
});

test("a story without sections offers no navigation", () => {
  const position = positionAt([], 12, 40);
  expect(position.index).toBe(-1);
  expect(position.previous).toBeNull();
  expect(position.next).toBeNull();
  expect(position.chapter).toEqual({ title: undefined, start: 0, end: 40 });
});
