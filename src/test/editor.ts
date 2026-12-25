import "fake-indexeddb/auto";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, vi } from "vite-plus/test";
import { type Library, addStory, deleteStory, resetExample, watchLibrary } from "../story-library";
import { fakeMedia } from "./fake-media";
import { objectUrls } from "./object-urls";
import { stubLayout } from "./visit";

export let media: ReturnType<typeof fakeMedia>;

beforeEach(() => {
  stubLayout({ visible: true });
  objectUrls.stub();
  media = fakeMedia();
});

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  const { stories } = await savedLibrary();
  await Promise.all(stories.map(({ id }) => deleteStory(id)));
  await resetExample();
  media.restore();
  vi.unstubAllGlobals();
});

/** What a second visit would find. */
export function savedLibrary() {
  return new Promise<Library>((resolve) => {
    const stop = watchLibrary((library) => {
      resolve(library);
      queueMicrotask(() => stop());
    });
  });
}

export const upload = (title: string) =>
  addStory({
    title,
    video: new Blob([`video of ${title}`], { type: "video/mp4" }),
    still: new Blob(["still"]),
  });

export const type = (field: HTMLInputElement, value: string) =>
  fireEvent.change(field, { target: { value } });

export function choose(file: File, button = "Video hochladen") {
  fireEvent.change(screen.getByLabelText(button, { selector: "input" }), {
    target: { files: [file] },
  });
}

export const loaded = () => waitFor(() => expect(screen.getByText("0:40")).toBeTruthy());

export const notStored = /Die Änderung konnte nicht gespeichert werden\. Löschen Sie/;

/** The control above the player with the open story's title. */
export const storyPicker = () => screen.findByRole("combobox", { name: "Boardstory" });
export const openStoryTitle = async () => (await storyPicker()).textContent;

/** Opens the list of stories. */
export async function listStories() {
  fireEvent.click(await storyPicker());
  const popup = within(await screen.findByRole("dialog", { name: "Boardstories" }));
  const field = popup.getByRole<HTMLInputElement>("combobox", { name: "Boardstory suchen" });
  const options = () => popup.queryAllByRole("option");
  return {
    field,
    titles: () => options().map(({ textContent }) => textContent),
    checked: () =>
      options()
        .filter((option) => option.querySelector("svg"))
        .map(({ textContent }) => textContent),
    // Without the type of input, Base UI takes it for the browser's autofill.
    search: (text: string) =>
      fireEvent.input(field, { target: { value: text }, inputType: "insertText" }),
    pick: (title: string) => fireEvent.click(popup.getByRole("option", { name: title })),
    closed: () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull()),
  };
}

export async function pickStory(title: string) {
  const list = await listStories();
  list.pick(title);
  await list.closed();
}
