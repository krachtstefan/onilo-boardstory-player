import { expect, test } from "vite-plus/test";
import sample from "@/assets/abschnitte-beispiel.json?raw";
import { readSectionFile } from "../section-import";

const file = (content: unknown) =>
  new Blob([typeof content === "string" ? content : JSON.stringify(content)]);

/** What an import into a 40-second story stores, without the ids. */
async function imported(content: unknown) {
  const sections = await readSectionFile(file(content), 40);
  return sections?.map(({ start, title }) => (title === undefined ? { start } : { start, title }));
}

test("reads the sample file teachers can download", async () => {
  expect(await imported(sample)).toEqual([
    { start: 0 },
    { start: 10.5, title: "Willkommen!" },
    { start: 23 },
  ]);
});

test("sorts the entries, adds the beginning and ignores unknown fields", async () => {
  expect(
    await imported([
      { start: 23, note: "zweite Seite" },
      { start: 10.5, title: " Willkommen! " },
    ]),
  ).toEqual([{ start: 0 }, { start: 10.5, title: "Willkommen!" }, { start: 23 }]);
});

test("an empty title is no title", async () => {
  expect(
    await imported([
      { start: 0, title: "" },
      { start: 10, title: "  " },
    ]),
  ).toEqual([{ start: 0 }, { start: 10 }]);
});

test("keeps starts finer than a hundredth and allows exactly half a second", async () => {
  expect(
    await imported([{ start: 10.1 }, { start: 10.6 }, { start: 20.0333 }, { start: 39.5 }]),
  ).toEqual([{ start: 0 }, { start: 10.1 }, { start: 10.6 }, { start: 20.0333 }, { start: 39.5 }]);
});

test("gives every section its own id", async () => {
  const sections = await readSectionFile(file(sample), 40);
  expect(new Set(sections?.map(({ id }) => id)).size).toBe(3);
});

test.each([
  ["no JSON", "Abschnitt 1: 0:10"],
  ["an empty file", ""],
  ["no list", { start: 10 }],
  ["no sections", []],
  ["nothing after the beginning", [{ start: 0, title: "Willkommen!" }]],
  ["a start in words", [{ start: "10" }]],
  ["a missing start", [{ title: "Willkommen!" }]],
  ["a title that is no text", [{ start: 10, title: 5 }]],
  ["a start before the video", [{ start: -1 }, { start: 10 }]],
  ["an endless start", '[{ "start": 1e999 }]'],
  ["a start too close to the beginning", [{ start: 0.4 }]],
  ["two starts too close together", [{ start: 10 }, { start: 10.4 }]],
  ["the same start twice", [{ start: 10 }, { start: 10 }]],
  ["a start too close to the end", [{ start: 39.6 }]],
  ["a start after the end", [{ start: 10 }, { start: 50 }]],
])("rejects %s", async (_, content) => {
  expect(await imported(content)).toBeUndefined();
});

test("rejects a file over 1 MB", async () => {
  const padding = " ".repeat(1024 * 1024);
  expect(await imported(`[{ "start": 10 }]${padding}`)).toBeUndefined();
});

test("rejects a file the browser can no longer read", async () => {
  const missing = file(sample);
  missing.text = async () => {
    throw new DOMException("File removed", "NotReadableError");
  };
  expect(await readSectionFile(missing, 40)).toBeUndefined();
});
