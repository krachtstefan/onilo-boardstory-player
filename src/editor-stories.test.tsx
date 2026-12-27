import "fake-indexeddb/auto";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vite-plus/test";
import {
  choose,
  listStories,
  loaded,
  media,
  notStored,
  openStoryTitle,
  pickStory,
  savedLibrary,
  storyPicker,
  type,
  upload,
} from "./test/editor";
import { deleteStory, exampleId, openStory } from "./story-library";
import { exampleStory } from "./example-story";
import { fillDisk } from "./test/break-store";
import { whileHeld } from "./test/hold-store";
import { databaseName, loseVideos } from "./test/lose-videos";
import { objectUrls } from "./test/object-urls";
import { visit } from "./test/visit";

const exampleTitle = exampleStory.title;

const example = `${exampleTitle} (Beispiel)`;

/** The title field once the story with this title is open. */
const titled = (title: string) =>
  waitFor(() => {
    // The example has many more textboxes to check by role.
    const field = screen.getByLabelText<HTMLInputElement>("Titel der Boardstory", {
      selector: "input",
    });
    expect(field.value).toBe(title);
    return field;
  });

const savedTitle = async () => (await savedLibrary()).active.title;

const mp4 = (name = "Der Drache.mp4", content = "\0\0\0\x18ftypmp42") =>
  new File([content], name, { type: "video/mp4" });

const uploadButton = (name: string) => screen.findByRole("button", { name });

describe("stories", () => {
  test("the example is listed and active on the first visit", async () => {
    await visit("/editor");
    expect(await openStoryTitle()).toBe(example);
    const link = screen.getByRole("link", { name: "Im Player ansehen" });
    expect(link.getAttribute("href")).toBe("/player");
    expect(link.textContent).toBe("Im Player ansehen");
    expect(screen.queryByRole("button", { name: "Boardstory löschen" })).toBeNull();
  });

  test("switching makes the other story active and deletes nothing", async () => {
    const id = await upload("Der Drache");
    await visit("/editor");
    expect(await openStoryTitle()).toBe("Der Drache");
    const picker = await storyPicker();
    const list = await listStories();
    list.pick(example);
    // The control shows the choice at once instead of jumping back until it is stored.
    expect(picker.textContent).toBe(example);
    await list.closed();
    await titled(exampleTitle);
    await pickStory("Der Drache");
    await titled("Der Drache");
    expect(await savedLibrary()).toMatchObject({ active: { id }, stories: [{}, { id }] });
    await waitFor(() => expect(objectUrls.open()).toHaveLength(1));
    expect(await objectUrls.read(objectUrls.open()[0])).toBe("video of Der Drache");
  });

  test("the list has a check mark for the open story, and typing filters it", async () => {
    await upload("Der Drache");
    await upload("Eine Laterne für Mila");
    await visit("/editor");
    const list = await listStories();
    expect(list.titles()[0]).toBe(example);
    expect(list.titles().slice(1).toSorted()).toEqual(["Der Drache", "Eine Laterne für Mila"]);
    expect(list.checked()).toEqual(["Eine Laterne für Mila"]);
    list.search("LATERNE FUR");
    await waitFor(() => expect(list.titles()).toEqual(["Eine Laterne für Mila"]));
    list.search("beispiel");
    await waitFor(() => expect(list.titles()).toEqual([example]));
    list.search("Einhorn");
    await screen.findByText("Keine Boardstory passt zu Ihrer Suche.");
    expect(list.titles()).toEqual([]);

    list.search("drache");
    await waitFor(() => expect(list.titles()).toEqual(["Der Drache"]));
    expect(screen.queryByText("Keine Boardstory passt zu Ihrer Suche.")).toBeNull();
    // The first match is ready to be opened with Enter.
    fireEvent.keyDown(list.field, { key: "Enter" });
    await titled("Der Drache");
    expect(await savedTitle()).toBe("Der Drache");
    const picker = await storyPicker();
    await waitFor(() => expect(document.activeElement).toBe(picker));
    // The next search starts from all stories.
    await list.closed();
    expect((await listStories()).titles()).toHaveLength(3);
  });

  test("closing the list without a choice changes nothing", async () => {
    await upload("Der Drache");
    await visit("/editor");
    const list = await listStories();
    list.search("Mond");
    await waitFor(() => expect(list.titles()).toEqual([example]));
    fireEvent.keyDown(list.field, { key: "Escape" });
    await list.closed();
    const picker = await storyPicker();
    expect(document.activeElement).toBe(picker);
    expect(await openStoryTitle()).toBe("Der Drache");
    // Nor does typing while the list is closed.
    fireEvent.keyDown(picker, { key: "S" });
    expect(await openStoryTitle()).toBe("Der Drache");
    expect(await savedTitle()).toBe("Der Drache");
  });

  test("switching quickly only opens the last story's video", async () => {
    const drache = await upload("Der Drache");
    const laterne = await upload("Eine Laterne für Mila");
    await visit("/editor");
    for (const id of [drache, laterne, exampleId, laterne, drache]) await openStory(id);
    await waitFor(async () => {
      expect(await Promise.all(objectUrls.open().map(objectUrls.read))).toEqual([
        "video of Der Drache",
      ]);
    });
    cleanup();
    expect(objectUrls.open()).toEqual([]);
  });

  test("deleting asks first and then opens the example", async () => {
    await upload("Der Drache");
    await openStory(exampleId);
    await visit("/editor");
    await pickStory("Der Drache");
    fireEvent.click(await screen.findByRole("button", { name: "Boardstory löschen" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Boardstory löschen?" }));
    expect(
      dialog.getByText(
        "„Der Drache“ wird mit allen Abschnitten gelöscht. Das lässt sich nicht rückgängig machen. Abgegebene Aufnahmen bleiben erhalten.",
      ),
    ).toBeTruthy();
    fireEvent.click(dialog.getByRole("button", { name: "Abbrechen" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect((await savedLibrary()).stories).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Boardstory löschen" }));
    const again = within(await screen.findByRole("dialog"));
    fireEvent.click(again.getByRole("button", { name: "Löschen" }));
    await titled(exampleTitle);
    expect(await savedLibrary()).toMatchObject({ active: { id: exampleId }, stories: [{}] });
    expect(document.activeElement).toBe(await storyPicker());
    expect(await openStoryTitle()).toBe(example);
  });

  test("“Löschen” deletes the story in the list, even while that choice is still being stored", async () => {
    await upload("Der Drache");
    await upload("Eine Laterne für Mila");
    await visit("/editor");
    await titled("Eine Laterne für Mila");
    await whileHeld(databaseName, "settings", async () => {
      await pickStory("Der Drache");
      fireEvent.click(screen.getByRole("button", { name: "Boardstory löschen" }));
      const dialog = within(await screen.findByRole("dialog", { description: /„Der Drache“/ }));
      fireEvent.click(dialog.getByRole("button", { name: "Löschen" }));
    });
    await titled(exampleTitle);
    expect(await savedLibrary()).toMatchObject({
      stories: [{ id: exampleId }, { title: "Eine Laterne für Mila" }],
    });
  });

  test("the list closes when another tab opens a story, and stays closed on the way back", async () => {
    const drache = await upload("Der Drache");
    const laterne = await upload("Eine Laterne für Mila");
    await visit("/editor");
    const list = await listStories();
    await openStory(drache);
    await titled("Der Drache");
    await list.closed();
    await openStory(laterne);
    await titled("Eine Laterne für Mila");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("a full disk keeps the active story when switching or deleting and says what to do", async () => {
    await upload("Der Drache");
    await visit("/editor");
    await storyPicker();
    fillDisk("settings");
    await pickStory(example);
    await screen.findByRole("combobox", { name: "Boardstory", description: notStored });
    expect(await openStoryTitle()).toBe("Der Drache");
    const button = screen.getByRole("button", {
      name: "Boardstory löschen",
      description: notStored,
    });
    fireEvent.click(button);
    const dialog = within(await screen.findByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: "Löschen" }));
    await screen.findByRole("button", { name: "Boardstory löschen", description: notStored });
    expect((await savedLibrary()).stories).toHaveLength(2);
  });

  test("a story whose video is gone says so, and the player opens the example", async () => {
    await upload("Der Drache");
    await loseVideos(databaseName);
    await visit("/editor");
    await screen.findByText(/Das Video dieser Boardstory fehlt/);
    expect(
      screen.getByRole("combobox", { description: /Das Video dieser Boardstory fehlt/ }),
    ).toBeTruthy();
    // It isn't the one that opens in the player, so nothing leads there.
    expect(screen.queryByRole("link", { name: "Im Player ansehen" })).toBeNull();
    const button = screen.getByRole("button", {
      name: "Im Player ansehen",
      description: /Das Video dieser Boardstory fehlt/,
    });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    cleanup();
    const { heading } = await visit("/player");
    expect(heading.textContent).toBe(exampleTitle);
  });
});

describe("the title", () => {
  beforeEach(async () => {
    await upload("Der Drache");
    await visit("/editor");
  });

  test("is stored when leaving the field, and the list shows it", async () => {
    const field = await titled("Der Drache");
    type(field, " Der kleine Drache ");
    expect(await savedTitle()).toBe("Der Drache");
    fireEvent.blur(field);
    await waitFor(async () => expect(await openStoryTitle()).toBe("Der kleine Drache"));
    expect(field.value).toBe("Der kleine Drache");
    expect(await savedTitle()).toBe("Der kleine Drache");
    await screen.findByText("Titel gespeichert.");
  });

  test.each([
    ["  ", "Geben Sie einen Titel ein."],
    ["x".repeat(101), "Der Titel darf höchstens 100 Zeichen lang sein."],
  ])("“%s” shows an error and keeps the stored title", async (value, message) => {
    const field = await titled("Der Drache");
    type(field, value);
    expect(screen.queryByText(message)).toBeNull();
    fireEvent.submit(field);
    await screen.findByText(message);
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(field.value).toBe(value);
    expect(await savedTitle()).toBe("Der Drache");

    type(field, "x".repeat(100));
    fireEvent.submit(field);
    await waitFor(async () => expect(await savedTitle()).toBe("x".repeat(100)));
    expect(screen.queryByText(message)).toBeNull();
    expect(field.getAttribute("aria-invalid")).toBe("false");
  });

  test("a full disk brings the stored title back and says what to do", async () => {
    const field = await titled("Der Drache");
    fillDisk("stories");
    type(field, "Der kleine Drache");
    fireEvent.blur(field);
    await screen.findByText(notStored);
    expect(field.value).toBe("Der Drache");
    expect(await savedTitle()).toBe("Der Drache");
  });

  test("text typed while an earlier title is still being stored stays and is stored too", async () => {
    const field = await titled("Der Drache");
    type(field, "Der kleine");
    fireEvent.submit(field);
    await new Promise((resolve) => setTimeout(resolve));
    type(field, "Der kleine Drache");
    await waitFor(async () => expect(await savedTitle()).toBe("Der kleine"));
    expect(field.value).toBe("Der kleine Drache");
    fireEvent.blur(field);
    await waitFor(async () => expect(await savedTitle()).toBe("Der kleine Drache"));
  });

  test("text nobody has confirmed yet is stored when the story closes", async () => {
    type(await titled("Der Drache"), "Der kleine Drache");
    await openStory(exampleId);
    await titled(exampleTitle);
    await waitFor(async () => {
      expect((await savedLibrary()).stories[1]?.title).toBe("Der kleine Drache");
    });
  });
});

describe("uploading", () => {
  const wrongFile = "Wählen Sie eine MP4-Datei mit höchstens 500 MB.";
  const unplayable = "Dieses Video lässt sich nicht abspielen. Wählen Sie eine andere MP4-Datei.";
  const notSaved =
    "Das Video konnte nicht gespeichert werden. Löschen Sie Boardstories, die Sie nicht mehr brauchen, oder öffnen Sie die Seite in einem normalen Browserfenster statt im privaten Modus.";

  beforeEach(async () => {
    await visit("/editor");
    await storyPicker();
  });

  test("the button comes with the hint that the reading text has to be in the video", () => {
    expect(
      screen.getByRole("button", {
        name: "Video hochladen",
        description: /^Wählen Sie ein Video, in dem der Lesetext schon zu sehen ist/,
      }),
    ).toBeTruthy();
  });

  test("a new story opens with its file name selected as title", async () => {
    choose(mp4("Der Drache im Schulgarten.MP4"));
    await uploadButton("Wird geprüft …");
    const field = await titled("Der Drache im Schulgarten");
    // The story opens as soon as it is stored, just before the upload reports its result.
    await waitFor(() => expect(document.activeElement).toBe(field));
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, field.value.length]);
    expect(await openStoryTitle()).toBe("Der Drache im Schulgarten");
    await uploadButton("Video hochladen");
    // Only the editor's own player still holds a video.
    await waitFor(() => expect(objectUrls.open()).toHaveLength(1));

    cleanup();
    await visit("/");
    const card = screen.getByRole("link", { name: /^Der Drache im Schulgarten/ });
    const still = within(card).getByRole("presentation");
    await waitFor(async () => {
      expect(await objectUrls.read(still.getAttribute("src"))).toBe("frame at 4");
    });
  });

  test.each([
    ["another type", mp4("Der Drache.mov"), wrongFile],
    ["another type with the right name", mp4("Der Drache.mp4", "GIF89a, not a video"), wrongFile],
    ["an empty file", mp4("Der Drache.mp4", ""), wrongFile],
    [
      "more than 500 MB",
      Object.defineProperty(mp4(), "size", { value: 500 * 1024 * 1024 + 1 }),
      wrongFile,
    ],
  ])("rejects %s and keeps the active story", async (_, file, message) => {
    choose(file);
    await screen.findByText(message);
    expect(
      screen.getByRole("button", { name: "Video hochladen", description: new RegExp(message) }),
    ).toBeTruthy();
    expect((await savedLibrary()).stories).toHaveLength(1);
    // Another try starts without the old message.
    choose(mp4());
    await waitFor(() => expect(screen.queryByText(message)).toBeNull());
    await titled("Der Drache");
  });

  test.each([
    ["can't be decoded", { playable: false }],
    ["has no picture", { width: 0 }],
    ["has no known length", { duration: Infinity }],
  ])("rejects a video that %s", async (_, file) => {
    Object.assign(media.file, file);
    choose(mp4());
    await screen.findByText(unplayable);
    expect((await savedLibrary()).stories).toHaveLength(1);
    expect(objectUrls.open()).toEqual([]);
  });

  test("a full disk keeps the active story and says what to do", async () => {
    fillDisk("videos");
    choose(mp4());
    await screen.findByText(notSaved);
    expect(await openStoryTitle()).toBe(example);
    expect((await savedLibrary()).stories).toHaveLength(1);
  });

  test("a browser that can't draw the still keeps the active story", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    choose(mp4());
    await screen.findByText(unplayable);
    expect((await savedLibrary()).stories).toHaveLength(1);
    expect(objectUrls.open()).toEqual([]);
  });

  test("coming back to the new story leaves the focus alone", async () => {
    choose(mp4());
    await titled("Der Drache");
    await pickStory(example);
    await titled(exampleTitle);
    await pickStory("Der Drache");
    await titled("Der Drache");
    const picker = await storyPicker();
    await waitFor(() => expect(document.activeElement).toBe(picker));
  });

  test("a second video has to wait for the first", async () => {
    const release = media.holdBack();
    choose(mp4("Erstes.mp4"));
    const button = await uploadButton("Wird geprüft …");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    choose(mp4("Zweites.mp4"));
    release();
    await titled("Erstes");
    await waitFor(() => expect(button.getAttribute("aria-disabled")).not.toBe("true"));
    expect((await savedLibrary()).stories).toHaveLength(2);
    choose(mp4("Zweites.mp4"));
    await titled("Zweites");
  });

  test("screen readers hear that an upload has started", async () => {
    const release = media.holdBack();
    // A status that only appears together with its text would stay silent.
    const statuses = screen.getAllByRole("status");
    const heard = () => statuses.map(({ textContent }) => textContent).join("");
    expect(heard()).toBe("");
    choose(mp4());
    await waitFor(() => expect(heard()).toBe("Das Video wird geprüft und gespeichert …"));
    release();
    await titled("Der Drache");
    await waitFor(() => expect(heard()).toBe(""));
  });

  test("the new story opens even if the teacher switched and deleted stories meanwhile", async () => {
    const drache = await upload("Der Drache");
    const release = media.holdBack();
    await titled("Der Drache");
    choose(mp4("Neu.mp4"));
    await pickStory(example);
    await titled(exampleTitle);
    await deleteStory(drache);
    release();
    await titled("Neu");
    expect(await savedLibrary()).toMatchObject({
      active: { title: "Neu" },
      stories: [{ id: exampleId }, { title: "Neu" }],
    });
  });

  test("a list that is still open closes when the new story opens", async () => {
    const release = media.holdBack();
    choose(mp4());
    const list = await listStories();
    release();
    const field = await titled("Der Drache");
    await list.closed();
    await waitFor(() => expect(document.activeElement).toBe(field));
    expect(await openStoryTitle()).toBe("Der Drache");
  });

  test("leaving the page doesn't lose the upload", async () => {
    const release = media.holdBack();
    choose(mp4());
    cleanup();
    release();
    await waitFor(async () => expect(await savedTitle()).toBe("Der Drache"));
    expect(objectUrls.open()).toEqual([]);
  });

  test("a long file name is cut to a valid title, and an empty one gets a word", async () => {
    choose(mp4(`${"x".repeat(150)}.mp4`));
    await titled("x".repeat(100));
    expect(await savedTitle()).toBe("x".repeat(100));
    choose(mp4(".mp4"));
    await titled("Ohne Titel");
  });
});

describe("leaving the editor during an upload", () => {
  let go: (path: string, heading: string) => Promise<HTMLElement>;
  let release: () => void;

  beforeEach(async () => {
    const { router } = await visit("/editor");
    await storyPicker();
    go = (path, heading) => {
      act(() => router.history.push(path));
      return screen.findByRole("heading", { level: 1, name: heading });
    };
    release = media.holdBack();
  });
  const leave = () => go("/recordings", "Aufnahmen");
  const comeBack = async () => {
    const heading = await go("/editor", "Boardstory vorbereiten");
    await storyPicker();
    return heading;
  };

  test("coming back shows that it's still running, and a second one has to wait", async () => {
    choose(mp4("Erstes.mp4"));
    await uploadButton("Wird geprüft …");
    await leave();
    await comeBack();
    const button = await uploadButton("Wird geprüft …");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    choose(mp4("Zweites.mp4"));
    release();
    await titled("Erstes");
    await waitFor(() => expect(button.getAttribute("aria-disabled")).not.toBe("true"));
    expect((await savedLibrary()).stories).toHaveLength(2);
  });

  test("a story that is ready by then opens with its title selected, but only the first time", async () => {
    choose(mp4());
    await leave();
    release();
    await waitFor(async () => expect(await savedTitle()).toBe("Der Drache"));
    await comeBack();
    const field = await titled("Der Drache");
    await waitFor(() => expect(document.activeElement).toBe(field));
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, "Der Drache".length]);
    expect(await uploadButton("Video hochladen")).toBeTruthy();

    await leave();
    const heading = await comeBack();
    await titled("Der Drache");
    expect(document.activeElement).toBe(heading);
  });

  test("a failure is waiting on the way back, but only the first time", async () => {
    const message = /^Dieses Video lässt sich nicht abspielen/;
    media.file.playable = false;
    choose(mp4());
    await leave();
    const checked = vi.spyOn(URL, "revokeObjectURL");
    release();
    await waitFor(() => expect(checked).toHaveBeenCalled());
    media.file.playable = true;
    await comeBack();
    await screen.findByText(message);

    await leave();
    await comeBack();
    await loaded();
    expect(screen.queryByText(message)).toBeNull();
  });
});
