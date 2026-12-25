import { z } from "zod";
import { type EditableSection, isLongEnough, withId } from "./section-editing";

const MAX_BYTES = 1024 * 1024;

const sectionFile = z.array(
  z.object({ start: z.number().nonnegative(), title: z.string().trim().optional() }),
);

async function readJson(file: Blob): Promise<unknown> {
  try {
    return JSON.parse(await file.text());
  } catch {
    return undefined;
  }
}

/** The sections in a JSON file, ready to replace a story's own. Undefined if anything is wrong. */
export async function readSectionFile(
  file: Blob,
  duration: number,
): Promise<EditableSection[] | undefined> {
  if (file.size > MAX_BYTES) return undefined;
  const { data } = sectionFile.safeParse(await readJson(file));
  if (!data) return undefined;
  const sorted = data
    .map(({ start, title }) => (title ? { start, title } : { start }))
    .toSorted((a, b) => a.start - b.start);
  const sections = sorted[0]?.start === 0 ? sorted : [{ start: 0 }, ...sorted];
  const valid =
    sections.length > 1 &&
    sections.every(({ start }, index) =>
      isLongEnough((sections[index + 1]?.start ?? duration) - start),
    );
  return valid ? sections.map(withId) : undefined;
}
