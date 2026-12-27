import { describe, expect, test } from "vite-plus/test";
import { type Section, positionAt, sectionNear } from "../sections";

const sections: Section[] = [
  { start: 0 },
  { start: 10, title: "Bald geht es los" },
  { start: 20 },
  { start: 30, title: "Die neue Klasse" },
];

const at = (time: number) => positionAt(sections, time, 40);

describe("Zurück", () => {
  test("includes the exact three-second boundary for fractional cue points", () => {
    const fractional = [{ start: 0 }, { start: 126.7 }];
    const back = (time: number) => positionAt(fractional, time, 150).previous?.start;
    expect(back(129.69)).toBe(0);
    expect(back(129.7)).toBe(126.7);
    expect(back(129.71)).toBe(126.7);
  });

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
  test("keeps the upcoming section available right up to its cue", () => {
    expect(at(9.96).next).toEqual({ start: 10, number: 2 });
    expect(at(9.96).index).toBe(0);
    expect(at(9.96).chapter.title).toBeUndefined();
    expect(at(10).next).toEqual({ start: 20, number: 3 });
    expect(at(10).chapter.title).toBe("Bald geht es los");
  });

  test("moves on when Chrome reports a seek to 133.17 two microseconds short", () => {
    const cues = [{ start: 0 }, { start: 133.17 }, { start: 134.74 }];
    expect(positionAt(cues, 133.169998, 150).next?.start).toBe(134.74);
    // Ten times that error still counts as having arrived.
    expect(positionAt(cues, 133.16998, 150).next?.start).toBe(134.74);
    expect(positionAt(cues, 133.169, 150).next?.start).toBe(133.17);
  });

  test("ends in the last section", () => {
    expect(at(31).next).toBeNull();
  });
});

describe("chapter boundaries", () => {
  test("chapter jumps skip untitled sections, even from the middle of a chapter", () => {
    expect(at(5).previousChapter).toBeNull();
    expect(at(5).nextChapter?.start).toBe(10);
    expect(at(25).previousChapter?.start).toBe(0);
    expect(at(25).nextChapter?.start).toBe(30);
    expect(at(30).previousChapter?.start).toBe(10);
    expect(at(35).previousChapter?.start).toBe(10);
    expect(at(35).nextChapter).toBeNull();
  });

  test("untitled stories have no chapter jumps", () => {
    const position = positionAt([{ start: 0 }, { start: 5 }], 6, 12);
    expect(position.previousChapter).toBeNull();
    expect(position.nextChapter).toBeNull();
  });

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

/** The start of the section that a point on the timeline means, at two pixels per second. */
const meant = (x: number, duration = 300) =>
  sectionNear([{ start: 0 }, { start: 62 }, { start: 244 }, { start: 247 }], {
    x,
    width: 600,
    duration,
  })?.start;

describe("a point on the timeline", () => {
  test("means a section up to four pixels beside its mark", () => {
    expect(meant(124)).toBe(62);
    expect(meant(120)).toBe(62);
    expect(meant(128)).toBe(62);
    expect(meant(119.9)).toBeUndefined();
    expect(meant(128.1)).toBeUndefined();
  });

  test("means the nearer one of two marks that are six pixels apart", () => {
    expect(meant(488)).toBe(244);
    expect(meant(490.9)).toBe(244);
    expect(meant(491.1)).toBe(247);
    expect(meant(494)).toBe(247);
  });

  test("means no section at the very beginning, where the first one has no mark", () => {
    expect(meant(0)).toBeUndefined();
  });

  test("means no section before the video's length is known", () => {
    expect(meant(124, 0)).toBeUndefined();
    expect(meant(0, 0)).toBeUndefined();
  });
});
