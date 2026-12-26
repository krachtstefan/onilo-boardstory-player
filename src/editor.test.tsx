import "fake-indexeddb/auto";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vite-plus/test";
import {
  choose,
  loaded,
  media,
  notStored,
  openStoryTitle,
  savedLibrary,
  type,
  upload,
} from "./test/editor";
import { editSections, resetExample } from "./story-library";
import { exampleStory } from "./example-story";
import { fillDisk } from "./test/break-store";
import { visit } from "./test/visit";

const rows = () =>
  screen
    .queryAllByRole("listitem")
    .filter((row) => within(row).queryAllByRole("textbox").length > 0);
/** What the list shows, for example "1 0:00,00 Willkommen!". */
const shown = () =>
  rows().map((row) =>
    [
      within(row).getAllByRole("button")[0]?.textContent,
      within(row).getByRole<HTMLInputElement>("textbox", { name: /^Beginn/ }).value,
      within(row).getByRole<HTMLInputElement>("textbox", { name: /^Titel/ }).value,
    ]
      .join(" ")
      .trim(),
  );
/** Which rows have the mark of a titled section. */
const marked = () => rows().map((row) => row.querySelector("[data-slot=title-mark]") !== null);
const timeOf = (number: number) =>
  screen.getByRole<HTMLInputElement>("textbox", { name: `Beginn von Abschnitt ${number}` });
const titleOf = (number: number) =>
  screen.getByRole<HTMLInputElement>("textbox", { name: `Titel von Abschnitt ${number}` });
const stored = async () =>
  (await savedLibrary()).active.sections.map(({ start, title }) =>
    title ? { start, title } : { start },
  );
const video = () => {
  const element = document.querySelector("video");
  if (!element) throw new Error("The player has no video");
  return element;
};
const addButton = () => screen.getByRole("button", { name: "Neuer Abschnitt" });
const isDisabled = () => addButton().getAttribute("aria-disabled") === "true";
/** Moves the video to a place where a section fits, or doesn't. */
const moveTo = async (time: number, { fits }: { fits: boolean }) => {
  video().currentTime = time;
  await waitFor(() => expect(isDisabled()).toBe(!fits));
};
const addAt = async (time: number) => {
  await moveTo(time, { fits: true });
  fireEvent.click(addButton());
};

/** Has the focus after a click on the video. */
const player = () => {
  const element = video().closest<HTMLElement>("[data-media-player]");
  if (!element) throw new Error("The video is outside of the player");
  return element;
};
/** Presses and releases a key where the focus is. */
function press(
  key: string,
  modifiers?: Pick<KeyboardEventInit, "shiftKey" | "ctrlKey" | "metaKey">,
) {
  const { activeElement } = document;
  if (!activeElement) throw new Error("Nothing has the focus");
  fireEvent.keyDown(activeElement, { key, ...modifiers });
  fireEvent.keyUp(activeElement, { key, ...modifiers });
}

const looksPressed = (name: string) =>
  screen.getByRole("button", { name }).hasAttribute("data-pressed");
const isOver = (name: string) => waitFor(() => expect(looksPressed(name)).toBe(false));

const menuButton = () => screen.findByRole("button", { name: "Aktionen für alle Abschnitte" });

/** While the menu is open, `screen` only finds what is in it. */
async function openMenu() {
  fireEvent.click(await menuButton());
  return within(await screen.findByRole("menu", { name: "Aktionen für alle Abschnitte" }));
}
async function closeMenu() {
  fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
}
async function offered() {
  const actions = (await openMenu()).getAllByRole("menuitem").map((item) => item.textContent);
  const lines = screen.queryAllByRole("separator").length;
  await closeMenu();
  return { actions, lines };
}

const importAction = "Abschnitte aus Datei importieren";

// Playwright covers opening the native picker. Here the teacher has already chosen a file.
const importFile = (content: unknown) =>
  choose(new File([JSON.stringify(content)], "abschnitte.json"), importAction);

function startSlowImport() {
  const file = new File([], "langsam.json");
  let finish!: (text: string) => void;
  file.text = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  choose(file, importAction);
  return () => act(async () => finish('[{"start":20}]'));
}

/** Expects the controls that need the video's length to be locked, with this reason. */
async function expectLocked(description: RegExp) {
  const add = screen.getByRole("button", { name: "Neuer Abschnitt", description });
  expect(add.getAttribute("aria-disabled")).toBe("true");
  const time = screen.getByRole<HTMLInputElement>("textbox", {
    name: "Beginn von Abschnitt 2",
    description,
  });
  expect(time.readOnly).toBe(true);
  const item = (await openMenu()).getByRole("menuitem", { name: importAction, description });
  expect(item.getAttribute("aria-disabled")).toBe("true");
  // A locked entry neither opens the file picker nor closes the menu.
  const openPicker = vi.spyOn(HTMLInputElement.prototype, "click");
  fireEvent.click(item);
  expect(openPicker).not.toHaveBeenCalled();
  await closeMenu();
}

const importQuestion = () => screen.findByRole("dialog", { name: "Abschnitte ersetzen?" });

async function answer(question: string, warning: RegExp, choice: string) {
  const dialog = await screen.findByRole("dialog", { name: question, description: warning });
  fireEvent.click(within(dialog).getByRole("button", { name: choice }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}
async function removeAll(choice: string) {
  fireEvent.click((await openMenu()).getByRole("menuitem", { name: "Alle Abschnitte entfernen" }));
  await answer("Alle Abschnitte entfernen?", /Das lässt sich nicht rückgängig machen\.$/, choice);
}

const storyTitle = () =>
  screen.findByLabelText<HTMLInputElement>("Titel der Boardstory", { selector: "input" });
async function rename(title: string) {
  const field = await storyTitle();
  type(field, title);
  fireEvent.blur(field);
  await screen.findByText("Titel gespeichert.");
}

const resetButton = () => screen.findByRole("button", { name: "Beispiel zurücksetzen" });
async function reset() {
  fireEvent.click(await resetButton());
  await answer("Beispiel zurücksetzen?", /Ihre Änderungen gehen verloren\.$/, "Zurücksetzen");
}

/** Opens the editor on a new story that already has these sections. */
async function open(...sections: { start: number; title?: string }[]) {
  await editSections({ id: await upload("Der Drache") }, () =>
    sections.map((section, index) => ({ ...section, id: `section-${index}` })),
  );
  await visit("/editor");
  await loaded();
}

describe("sections", () => {
  test("a new story has none and explains how to add one", async () => {
    await open();
    expect(screen.getByText(/^Noch keine Abschnitte\./)).toBeTruthy();
    expect(shown()).toEqual([]);
    expect(screen.queryByText("Beginn")).toBeNull();
    expect(screen.queryByRole("button", { name: "Wozu ein Titel?" })).toBeNull();
  });

  test("the header names the columns once, and every title field still says it's optional", async () => {
    await open({ start: 0, title: "Anfang" }, { start: 10 });
    expect(screen.getByText("Beginn")).toBeTruthy();
    expect(screen.getAllByText("(optional)")).toHaveLength(1);
    const titles = screen.getAllByRole<HTMLInputElement>("textbox", {
      name: /^Titel von Abschnitt/,
      description: /^\(optional\)/,
    });
    expect(titles.map(({ placeholder }) => placeholder)).toEqual(["", ""]);
  });

  test("the header explains what a title does, and screen readers only find its button", async () => {
    await open({ start: 0 }, { start: 10 });
    const button = screen.getByRole("button", { name: "Wozu ein Titel?" });
    for (const label of ["Nr.", "Beginn", "(optional)"]) {
      expect(screen.getByText(label).closest("[aria-hidden=true]")).toBeTruthy();
    }
    button.focus();
    fireEvent.click(button);
    const text = await screen.findByRole("dialog", { name: "Wozu ein Titel?" });
    expect(text.textContent).toMatch(/zu jedem Abschnitt springen.*Kapitel.*über dem Video/);
    fireEvent.keyDown(text, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(button);
  });

  test("the first one divides the story in two, during playback and without moving the focus", async () => {
    await open();
    await act(() => video().play());
    const button = addButton();
    button.focus();
    await addAt(12.5);
    await waitFor(() => expect(shown()).toEqual(["1 0:00,00", "2 0:12,50"]));
    expect(video().paused).toBe(false);
    expect(document.activeElement).toBe(button);
    await screen.findByText("Abschnitt 2 beginnt jetzt bei 0:12,50.");
    expect(await stored()).toEqual([{ start: 0 }, { start: 12.5 }]);
  });

  test("two quick presses add one section, two places add two", async () => {
    await open();
    await addAt(10);
    await addAt(10);
    await addAt(20);
    await waitFor(() => expect(shown()).toEqual(["1 0:00,00", "2 0:10,00", "3 0:20,00"]));
    expect(await stored()).toHaveLength(3);
  });

  test("the button is only enabled where a section fits, and keeps the focus", async () => {
    await open({ start: 0 }, { start: 10 });
    const tooClose =
      /^Hier kann kein neuer Abschnitt beginnen\. Zwischen zwei Abschnitten müssen mindestens 0,5 Sekunden liegen\./;
    const tooLate =
      /^Hier kann kein neuer Abschnitt beginnen\. Bis zum Ende des Videos müssen mindestens 0,5 Sekunden bleiben\./;
    const button = screen.getByRole("button", {
      name: "Neuer Abschnitt",
      description: tooClose,
    });
    expect(isDisabled()).toBe(true);
    act(() => button.focus());
    await moveTo(9.4, { fits: true });
    expect(screen.queryByRole("button", { description: /^Hier kann kein/ })).toBeNull();
    await moveTo(9.6, { fits: false });
    await moveTo(10.5, { fits: true });
    await moveTo(39.6, { fits: false });
    expect(addButton()).toBe(
      screen.getByRole("button", { name: "Neuer Abschnitt", description: tooLate }),
    );
    fireEvent.click(button);
    press("n");
    press("ArrowLeft");
    expect(video().currentTime).toBe(39.56);
    expect(document.activeElement).toBe(button);
    await addAt(20);
    // The new section starts right here, so there's no room for another one.
    await waitFor(() => expect(isDisabled()).toBe(true));
    expect(rows()).toHaveLength(3);
    // Nothing on screen explains it.
    const alerts = screen.getAllByRole("alert").map((alert) => alert.textContent);
    expect(alerts.join("")).toBe("");
  });

  test("N adds a section while the player has the focus, also with caps lock", async () => {
    await open();
    await act(() => video().play());
    await moveTo(10, { fits: true });
    act(() => player().focus());
    press("n");
    await waitFor(() => expect(shown()).toEqual(["1 0:00,00", "2 0:10,00"]));
    await screen.findByText("Abschnitt 2 beginnt jetzt bei 0:10,00.");
    expect(video().paused).toBe(false);
    expect(document.activeElement).toBe(player());
    await moveTo(20, { fits: true });
    press("N");
    await waitFor(() => expect(rows()).toHaveLength(3));
  });

  test("a held N adds one section, and with Cmd, Ctrl or Alt it adds none", async () => {
    await open();
    await moveTo(10, { fits: true });
    act(() => player().focus());
    for (const modifier of ["altKey", "ctrlKey", "metaKey"]) {
      expect(fireEvent.keyDown(player(), { key: "n", [modifier]: true })).toBe(true);
    }
    fireEvent.keyDown(player(), { key: "n" });
    await waitFor(() => expect(rows()).toHaveLength(2));
    await moveTo(20, { fits: true });
    fireEvent.keyDown(player(), { key: "n", repeat: true });
    fireEvent.keyUp(player(), { key: "n" });
    await moveTo(30, { fits: true });
    press("n");
    await waitFor(() => expect(shown()).toEqual(["1 0:00,00", "2 0:10,00", "3 0:30,00"]));
  });

  test("a full disk keeps the list as it was and says what to do", async () => {
    await open({ start: 0 }, { start: 10 });
    fillDisk("stories");
    await addAt(20);
    await screen.findByText(notStored);
    expect(shown()).toEqual(["1 0:00,00", "2 0:10,00"]);
  });

  test("a section that can't be removed stays, with the reason in its row", async () => {
    await open({ start: 0 }, { start: 10 }, { start: 20 });
    fillDisk("stories");
    const button = screen.getByRole("button", { name: "Abschnitt 2 entfernen" });
    button.focus();
    fireEvent.click(button);
    await screen.findByRole("button", { name: "Abschnitt 2 entfernen", description: notStored });
    expect(rows().map((row) => within(row).queryAllByText(notStored).length)).toEqual([0, 1, 0]);
    expect(document.activeElement).toBe(button);
    expect(screen.queryByText("Abschnitt 2 entfernt.")).toBeNull();
  });

  test("the number jumps to the section", async () => {
    await open({ start: 0 }, { start: 10 }, { start: 20 });
    fireEvent.click(screen.getByRole("button", { name: "Zu Abschnitt 3 springen" }));
    await waitFor(() => expect(video().currentTime).toBe(20));
    await waitFor(() => expect(rows()[2]?.getAttribute("aria-current")).toBe("true"));
    fireEvent.click(screen.getByRole("button", { name: "Zu Abschnitt 1 springen" }));
    await waitFor(() => expect(video().currentTime).toBe(0));
  });

  test("a title is stored when leaving its field, also for the first section", async () => {
    await open({ start: 0 }, { start: 10 });
    type(titleOf(1), "Anfang");
    fireEvent.blur(titleOf(1));
    type(titleOf(2), "Willkommen!");
    fireEvent.submit(titleOf(2));
    await waitFor(async () => {
      expect(await stored()).toEqual([
        { start: 0, title: "Anfang" },
        { start: 10, title: "Willkommen!" },
      ]);
    });
    await screen.findByText("Titel von Abschnitt 2 gespeichert.");
  });

  test("a row is marked once its title is stored, not while someone types, and until it's gone", async () => {
    await open({ start: 0 }, { start: 10, title: "Willkommen!" }, { start: 20 });
    expect(marked()).toEqual([false, true, false]);
    type(titleOf(3), "Danke!");
    type(titleOf(2), "");
    expect(marked()).toEqual([false, true, false]);
    fireEvent.blur(titleOf(3));
    fireEvent.blur(titleOf(2));
    await waitFor(() => expect(marked()).toEqual([false, false, true]));
  });

  test("a corrected time is stored on Enter, and the video jumps there", async () => {
    await open({ start: 0 }, { start: 10 }, { start: 20 });
    const field = timeOf(2);
    field.focus();
    type(field, "12.5");
    expect(await stored()).toEqual([{ start: 0 }, { start: 10 }, { start: 20 }]);
    expect(video().currentTime).toBe(0);
    fireEvent.submit(field);
    await waitFor(() => expect(video().currentTime).toBe(12.5));
    await waitFor(() => expect(field.value).toBe("0:12,50"));
    expect(document.activeElement).toBe(field);
    await screen.findByText("Abschnitt 2 beginnt jetzt bei 0:12,50.");
    expect(await stored()).toEqual([{ start: 0 }, { start: 12.5 }, { start: 20 }]);
  });

  test("a time outside its neighbors stays in the field with the allowed range", async () => {
    await open({ start: 0 }, { start: 34 }, { start: 36 }, { start: 38 });
    type(timeOf(3), "0:50,00");
    expect(screen.queryByText(/^Die Zeit muss/)).toBeNull();
    fireEvent.blur(timeOf(3));
    await screen.findByText("Die Zeit muss zwischen 0:34,50 und 0:37,50 liegen.");
    expect(timeOf(3).value).toBe("0:50,00");
    expect(video().currentTime).toBe(0);
    expect(await stored()).toHaveLength(4);

    type(timeOf(3), "0:37,50");
    fireEvent.blur(timeOf(3));
    await waitFor(() => expect(video().currentTime).toBe(37.5));
    expect(screen.queryByText(/^Die Zeit muss/)).toBeNull();
  });

  test("words are no time, and the last section stays before the end", async () => {
    await open({ start: 0 }, { start: 10 });
    type(timeOf(2), "gleich");
    fireEvent.submit(timeOf(2));
    await screen.findByText("Die Zeit muss zwischen 0:00,50 und 0:39,50 liegen.");
    expect(timeOf(2).getAttribute("aria-invalid")).toBe("true");
  });

  test("a rejected time shows the new limits after a neighbor moves", async () => {
    await open({ start: 0 }, { start: 10.5 }, { start: 16.5 }, { start: 23 });
    type(timeOf(2), "90");
    fireEvent.blur(timeOf(2));
    await screen.findByText("Die Zeit muss zwischen 0:00,50 und 0:16,00 liegen.");
    type(timeOf(3), "19");
    fireEvent.submit(timeOf(3));
    await screen.findByText("Die Zeit muss zwischen 0:00,50 und 0:18,50 liegen.");
    expect(timeOf(2).value).toBe("90");
    expect((await stored())[1]?.start).toBe(10.5);
  });

  test("a rejected time that now fits is saved and announced without a second jump", async () => {
    await open({ start: 0 }, { start: 10.5 }, { start: 16.5 }, { start: 23 });
    type(timeOf(2), "18");
    fireEvent.blur(timeOf(2));
    await screen.findByText(/^Die Zeit muss/);
    type(timeOf(3), "19");
    fireEvent.submit(timeOf(3));
    await screen.findByText("Abschnitt 2 beginnt jetzt bei 0:18,00.");
    await waitFor(() => expect(timeOf(2).value).toBe("0:18,00"));
    expect(screen.queryByText(/^Die Zeit muss/)).toBeNull();
    expect((await stored())[1]?.start).toBe(18);
    expect(video().currentTime).toBe(19);
  });

  test("a rejected time with focus waits for blur even if a neighbor moves", async () => {
    await open({ start: 0 }, { start: 10.5 }, { start: 16.5 });
    const field = timeOf(2);
    field.focus();
    type(field, "18");
    fireEvent.submit(field);
    await screen.findByText(/^Die Zeit muss/);
    const { active } = await savedLibrary();
    await editSections(active, (sections) =>
      sections.map((section, index) => (index === 2 ? { ...section, start: 19 } : section)),
    );
    await waitFor(() => expect(timeOf(3).value).toBe("0:19,00"));
    expect((await stored())[1]?.start).toBe(10.5);
    expect(field.getAttribute("aria-invalid")).toBe("true");
    act(() => field.blur());
    await waitFor(() => expect(video().currentTime).toBe(18));
  });

  test("an invalid time stays with its section when another one is added before it", async () => {
    await open({ start: 0 }, { start: 20 });
    type(timeOf(2), "0:99");
    fireEvent.blur(timeOf(2));
    await screen.findByText(/^Die Zeit muss/);
    await addAt(10);
    await waitFor(() => expect(shown()).toEqual(["1 0:00,00", "2 0:10,00", "3 0:99"]));
  });

  test("the first section can't be moved or removed", async () => {
    await open({ start: 0 }, { start: 10 });
    const start = screen.getByRole<HTMLInputElement>("textbox", { name: "Beginn von Abschnitt 1" });
    expect(start.value).toBe("0:00,00");
    expect(start.disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Abschnitt 1 entfernen" })).toBeNull();
  });

  test("removing counts the rest down and moves the focus to the section before", async () => {
    await open({ start: 0 }, { start: 10, title: "Willkommen!" }, { start: 20, title: "Danke!" });
    fireEvent.click(screen.getByRole("button", { name: "Abschnitt 2 entfernen" }));
    await waitFor(() => expect(shown()).toEqual(["1 0:00,00", "2 0:20,00 Danke!"]));
    expect(screen.getByText("Abschnitt 2 entfernt.")).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Zu Abschnitt 1 springen" }),
    );
  });

  test("the same message twice in a row is announced twice", async () => {
    await open({ start: 0 }, { start: 10 }, { start: 20 }, { start: 30 });
    fireEvent.click(screen.getByRole("button", { name: "Abschnitt 2 entfernen" }));
    const first = await screen.findByText("Abschnitt 2 entfernt.");
    await waitFor(() => expect(rows()).toHaveLength(3));
    fireEvent.click(screen.getByRole("button", { name: "Abschnitt 2 entfernen" }));
    // Screen readers only speak up for a new element or a new text.
    await waitFor(() => expect(first.isConnected).toBe(false));
    expect(screen.getByText("Abschnitt 2 entfernt.")).toBeTruthy();
  });

  test("removing the last other section leaves none, not even the first title", async () => {
    await open({ start: 0, title: "Anfang" }, { start: 10 });
    fireEvent.click(screen.getByRole("button", { name: "Abschnitt 2 entfernen" }));
    await screen.findByText(/^Noch keine Abschnitte\./);
    expect(await stored()).toEqual([]);
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Abschnitte" }));
  });

  test("the player has the controls of the assessment dialog, with adding a section beside the steps", async () => {
    await open();
    const controls = within(screen.getByRole("region", { name: "Wiedergabe" }));
    const buttons = controls.getAllByRole("button");
    expect(buttons).toEqual(
      [
        "Abspielen",
        "Bild zurück",
        "Bild vor",
        "Neuer Abschnitt",
        "Tastenkürzel",
        "Ton ausschalten",
        "Vollbild",
      ].map((name) => controls.getByRole("button", { name })),
    );
    expect(buttons.slice(1, 3).map((button) => button.textContent)).toEqual([
      "Bild zurück",
      "Bild vor",
    ]);
    expect(buttons.map((button) => button.getAttribute("aria-keyshortcuts"))).toEqual([
      "Space",
      "ArrowLeft",
      "ArrowRight",
      "N",
      null,
      "M",
      "F",
    ]);
  });

  test("“Bild vor” and “Bild zurück” stop the video and move it by one frame", async () => {
    await open();
    video().currentTime = 10;
    await act(() => video().play());
    fireEvent.click(screen.getByRole("button", { name: "Bild vor" }));
    await waitFor(() => expect(video().currentTime).toBe(10.04));
    expect(video().paused).toBe(true);
    const back = screen.getByRole("button", { name: "Bild zurück" });
    for (let count = 0; count < 3; count += 1) fireEvent.click(back);
    expect(video().currentTime).toBe(9.92);
    video().currentTime = 0.02;
    fireEvent.click(back);
    expect(video().currentTime).toBe(0);
  });

  test("stepping by a frame does nothing until the video's length is known", async () => {
    const release = media.holdBack();
    await upload("Der Drache");
    await visit("/editor");
    await waitFor(() => expect(video().querySelector("source")).toBeTruthy());
    const forward = screen.getByRole("button", { name: "Bild vor" });
    fireEvent.click(forward);
    fireEvent.click(screen.getByRole("button", { name: "Bild zurück" }));
    act(() => forward.focus());
    press(".");
    press(",");
    release();
    await loaded();
    expect(video().currentTime).toBe(0);
    fireEvent.click(forward);
    expect(video().currentTime).toBe(0.04);
  });

  test.each([
    ["the play button", () => screen.getByRole("button", { name: "Abspielen" })],
    ["the timeline", () => screen.getByRole("slider", { name: "Zeitleiste" })],
    ["“Neuer Abschnitt”", addButton],
    ["the video", player],
  ])("arrows, “,” and “.” move by one frame from %s", async (_, focused) => {
    await open({ start: 0 }, { start: 20 });
    video().currentTime = 10;
    act(() => focused().focus());
    await act(() => video().play());
    press("ArrowRight");
    await waitFor(() => expect(video().currentTime).toBe(10.04));
    expect(video().paused).toBe(true);
    press("ArrowRight");
    press(".");
    expect(video().currentTime).toBe(10.12);
    press("ArrowLeft");
    press(",");
    expect(video().currentTime).toBe(10.04);
  });

  test.each([
    ["the timeline", () => screen.getByRole("slider", { name: "Zeitleiste" })],
    ["the video", player],
  ])(
    "with Shift, the arrows stop the video and move it by one second from %s",
    async (_, focused) => {
      await open();
      video().currentTime = 10;
      act(() => focused().focus());
      await act(() => video().play());
      press("ArrowRight", { shiftKey: true });
      expect(looksPressed("Bild vor")).toBe(true);
      await waitFor(() => expect(video().currentTime).toBe(11));
      expect(video().paused).toBe(true);
      press("ArrowLeft", { shiftKey: true });
      press("ArrowLeft", { shiftKey: true });
      expect(looksPressed("Bild zurück")).toBe(true);
      expect(video().currentTime).toBe(9);
      video().currentTime = 0.4;
      press("ArrowLeft", { shiftKey: true });
      expect(video().currentTime).toBe(0);
    },
  );

  test("a held arrow keeps moving, and other keys with it stay with the browser", async () => {
    await open();
    video().currentTime = 10;
    act(() => player().focus());
    fireEvent.keyDown(player(), { key: "ArrowRight" });
    fireEvent.keyDown(player(), { key: "ArrowRight", repeat: true });
    fireEvent.keyDown(player(), { key: "ArrowRight", repeat: true });
    fireEvent.keyUp(player(), { key: "ArrowRight" });
    expect(video().currentTime).toBe(10.12);
    for (const modifier of ["altKey", "ctrlKey", "metaKey"]) {
      for (const key of ["ArrowLeft", " ", "m", "f"]) {
        // `fireEvent` returns false if the page has claimed the key.
        expect(fireEvent.keyDown(player(), { key, [modifier]: true })).toBe(true);
      }
    }
    // Scrolls up.
    expect(fireEvent.keyDown(player(), { key: " ", shiftKey: true })).toBe(true);
    expect(video().currentTime).toBe(10.12);
    expect(video().paused).toBe(true);
  });

  test("a key makes its button look pressed, even after a quick tap", async () => {
    await open();
    await moveTo(10, { fits: true });
    act(() => player().focus());
    fireEvent.keyDown(player(), { key: "ArrowRight" });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(looksPressed("Bild vor")).toBe(true);
    expect(looksPressed("Bild zurück")).toBe(false);
    fireEvent.keyUp(player(), { key: "ArrowRight" });
    await isOver("Bild vor");

    press("ArrowLeft");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(looksPressed("Bild zurück")).toBe(true);
    await isOver("Bild zurück");

    // Adding disables the button at once, but this press counted.
    fireEvent.keyDown(player(), { key: "n" });
    await waitFor(() => expect(isDisabled()).toBe(true));
    expect(looksPressed("Neuer Abschnitt")).toBe(true);
    fireEvent.keyUp(player(), { key: "n" });
    await isOver("Neuer Abschnitt");
    press("n");
    expect(looksPressed("Neuer Abschnitt")).toBe(false);
  });

  test("the space bar, K and M press their buttons, letters also with caps lock", async () => {
    await open();
    await act(async () => player().focus());
    press("m");
    await waitFor(() => expect(looksPressed("Ton einschalten")).toBe(true));
    expect(looksPressed("Abspielen")).toBe(false);
    await isOver("Ton einschalten");
    press("M");
    await waitFor(() => expect(looksPressed("Ton ausschalten")).toBe(true));
    press(" ");
    await waitFor(() => expect(looksPressed("Pause")).toBe(true));
    await isOver("Pause");
    // Held down, it still belongs to the player. Otherwise the page would scroll.
    expect(fireEvent.keyDown(player(), { key: " ", repeat: true })).toBe(false);
    press("k");
    await waitFor(() => expect(looksPressed("Abspielen")).toBe(true));
    await isOver("Abspielen");
    press("K");
    await waitFor(() => expect(looksPressed("Pause")).toBe(true));
  });

  test("↑ and ↓ change the volume, also on the focused timeline", async () => {
    await open();
    video().currentTime = 10;
    const volume = screen.getByRole("slider", { name: "Lautstärke" });
    for (const [index, focused] of [
      player(),
      screen.getByRole("slider", { name: "Zeitleiste" }),
    ].entries()) {
      await act(async () => focused.focus());
      press("ArrowDown");
      await waitFor(() =>
        expect(volume.getAttribute("aria-valuenow")).toBe(String(95 - index * 5)),
      );
    }
    // With Ctrl or Cmd they belong to the browser. The one after them shows that they did nothing.
    press("ArrowDown", { ctrlKey: true });
    press("ArrowDown", { metaKey: true });
    press("ArrowUp");
    await waitFor(() => expect(volume.getAttribute("aria-valuenow")).toBe("95"));
    expect(video().currentTime).toBe(10);
  });

  test("a text field keeps its arrows and letters", async () => {
    await open({ start: 0 }, { start: 20 });
    video().currentTime = 10;
    act(() => titleOf(2).focus());
    for (const key of ["ArrowLeft", "ArrowRight", ",", ".", "n"]) {
      expect(fireEvent.keyDown(titleOf(2), { key })).toBe(true);
      fireEvent.keyUp(titleOf(2), { key });
    }
    expect(video().currentTime).toBe(10);
    expect(rows()).toHaveLength(2);
  });
});

describe("the menu for all sections", () => {
  const fileActions = ["Abschnitte aus Datei importieren", "Beispieldatei herunterladen"];

  test("an uploaded story offers to remove its sections once it has some", async () => {
    await open();
    expect(await offered()).toEqual({ actions: fileActions, lines: 0 });
    await addAt(10);
    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(await offered()).toEqual({
      actions: [...fileActions, "Alle Abschnitte entfernen"],
      lines: 1,
    });
  });

  test("is the same for the example", async () => {
    await visit("/editor");
    expect(await offered()).toEqual({
      actions: [...fileActions, "Alle Abschnitte entfernen"],
      lines: 1,
    });
  });
});

describe("importing sections", () => {
  const wrongFile =
    "Die Datei konnte nicht importiert werden. Vergleichen Sie sie mit der Beispieldatei.";

  test("fills a story without sections right away and says so", async () => {
    await open();
    importFile([{ start: 23 }, { start: 10.5, title: "Willkommen!" }]);
    await waitFor(() => {
      expect(shown()).toEqual(["1 0:00,00", "2 0:10,50 Willkommen!", "3 0:23,00"]);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("3 Abschnitte importiert.")).toBeTruthy();
  });

  test("replaces all sections, but only after a confirmation", async () => {
    await open({ start: 0, title: "Anfang" }, { start: 10 });
    importFile([{ start: 20 }]);
    fireEvent.click(within(await importQuestion()).getByRole("button", { name: "Abbrechen" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(await stored()).toEqual([{ start: 0, title: "Anfang" }, { start: 10 }]);

    importFile([{ start: 20 }]);
    fireEvent.click(within(await importQuestion()).getByRole("button", { name: "Ersetzen" }));
    await waitFor(() => expect(shown()).toEqual(["1 0:00,00", "2 0:20,00"]));
    expect(await stored()).toEqual([{ start: 0 }, { start: 20 }]);
    const button = await menuButton();
    await waitFor(() => expect(document.activeElement).toBe(button));
  });

  test("asks before replacing sections added while the file was being read", async () => {
    await open();
    const finish = startSlowImport();
    await addAt(10);
    await waitFor(() => expect(rows()).toHaveLength(2));
    await finish();
    await importQuestion();
    expect(await stored()).toEqual([{ start: 0 }, { start: 10 }]);
  });

  test("a slow file cannot replace the file being confirmed", async () => {
    await open({ start: 0 }, { start: 10 });
    const finish = startSlowImport();
    importFile([{ start: 30 }]);
    const question = await importQuestion();
    await finish();
    fireEvent.click(within(question).getByRole("button", { name: "Ersetzen" }));
    await screen.findByText(/importiert\.$/);
    expect(await stored()).toEqual([{ start: 0 }, { start: 30 }]);
  });

  test("a slow file cannot reopen a question after all sections were removed", async () => {
    await open({ start: 0 }, { start: 10 });
    const finish = startSlowImport();
    await removeAll("Entfernen");
    await screen.findByText("Alle Abschnitte entfernt.");
    await finish();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("a wrong file changes nothing, doesn't ask and shows one message", async () => {
    await open({ start: 0 }, { start: 10 });
    importFile([{ start: 39.8 }]);
    await screen.findByRole("button", {
      name: "Aktionen für alle Abschnitte",
      description: wrongFile,
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(await stored()).toEqual([{ start: 0 }, { start: 10 }]);
    // The next file starts without the old message.
    importFile([{ start: 20 }]);
    await importQuestion();
    expect(screen.queryByText(wrongFile)).toBeNull();
  });

  test("a full disk keeps the sections and says what to do", async () => {
    await open();
    fillDisk("stories");
    importFile([{ start: 20 }]);
    await screen.findByText(notStored);
    expect(await stored()).toEqual([]);
  });
});

/** The one in the empty list. */
const importButton = () => screen.findByRole("button", { name: importAction });

describe("an empty list", () => {
  test("offers the import and the sample file, until there are sections", async () => {
    await open();
    const sample = screen.getByRole("link", { name: "Beispieldatei herunterladen" });
    const { href, download } = (await openMenu()).getByRole<HTMLAnchorElement>("menuitem", {
      name: "Beispieldatei herunterladen",
    });
    expect(sample).toMatchObject({ href, download });
    expect(download).toBe("abschnitte-beispiel.json");
    await closeMenu();

    const openPicker = vi.spyOn(HTMLInputElement.prototype, "click").mockReturnValue();
    fireEvent.click(await importButton());
    expect(openPicker).toHaveBeenCalledOnce();

    await addAt(10);
    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(screen.queryByRole("button", { name: importAction })).toBeNull();
    expect(screen.queryByRole("link", { name: "Beispieldatei herunterladen" })).toBeNull();
  });

  test("an import from there moves the focus to the heading, because the button is gone", async () => {
    await open();
    (await importButton()).focus();
    importFile([{ start: 20 }]);
    await waitFor(() => expect(shown()).toEqual(["1 0:00,00", "2 0:20,00"]));
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Abschnitte" }));
    expect(screen.getByText("2 Abschnitte importiert.")).toBeTruthy();
  });

  test("an import from the menu leaves the focus where it is", async () => {
    await open();
    const button = await menuButton();
    button.focus();
    importFile([{ start: 20 }]);
    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(document.activeElement).toBe(button);
  });

  test("a wrong file shows one message, which describes both controls", async () => {
    await open();
    const button = await importButton();
    button.focus();
    importFile([]);
    const message = /^Die Datei konnte nicht importiert werden/;
    expect(await screen.findAllByText(message)).toHaveLength(1);
    for (const name of [importAction, "Aktionen für alle Abschnitte"]) {
      expect(screen.getByRole("button", { name, description: message })).toBeTruthy();
    }
    expect(document.activeElement).toBe(button);
  });

  test("the import waits for the video's length and says why, the sample file doesn't", async () => {
    const release = media.holdBack();
    await upload("Der Drache");
    await visit("/editor");
    const button = await screen.findByRole("button", {
      name: importAction,
      description: "Das Video wird geladen …",
    });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    const openPicker = vi.spyOn(HTMLInputElement.prototype, "click");
    fireEvent.click(button);
    expect(openPicker).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Beispieldatei herunterladen" })).toBeTruthy();
    release();
    await waitFor(() => expect(button.getAttribute("aria-disabled")).not.toBe("true"));
  });
});

describe("when the video doesn't load", () => {
  beforeEach(() => {
    media.file.playable = false;
  });

  test("the example's message is about the connection, and nothing that needs its length works", async () => {
    await visit("/editor");
    await screen.findByText(
      "Das Video konnte nicht geladen werden. Prüfen Sie die Internetverbindung und laden Sie die Seite neu.",
    );
    await expectLocked(/^Das Video konnte nicht geladen werden/);
    expect(screen.queryByText("Das Video wird geladen …")).toBeNull();
    fireEvent.click(addButton());
    expect(screen.queryByText(/kann kein neuer Abschnitt/)).toBeNull();
    expect(await stored()).toHaveLength(exampleStory.sections.length);
  });

  test("an uploaded story's message doesn't blame the connection", async () => {
    await upload("Der Drache");
    await visit("/editor");
    const message = await screen.findByText(/^Das Video konnte nicht geladen werden/);
    expect(message.textContent).toBe(
      "Das Video konnte nicht geladen werden. Laden Sie die Seite neu. Wenn das nicht hilft, löschen Sie die Boardstory und laden Sie das Video noch einmal hoch.",
    );
  });
});

test("everything that needs the video's length is locked until then and says why", async () => {
  const release = media.holdBack();
  await editSections({ id: await upload("Der Drache") }, () => [
    { id: "a", start: 0 },
    { id: "b", start: 10 },
  ]);
  await visit("/editor");
  await screen.findByText("Das Video wird geladen …");
  await expectLocked(/^Das Video wird geladen …/);
  release();
  await waitFor(() => expect(screen.queryByText("Das Video wird geladen …")).toBeNull());
  expect(timeOf(2).readOnly).toBe(false);
  const item = (await openMenu()).getByRole("menuitem", { name: importAction });
  expect(item.getAttribute("aria-disabled")).not.toBe("true");
  await closeMenu();
  await moveTo(5, { fits: true });
});

describe("removing all sections", () => {
  test("leaves none after a confirmation, says so and moves the focus to the heading", async () => {
    await open({ start: 0, title: "Anfang" }, { start: 10 }, { start: 20 });
    await removeAll("Entfernen");
    await screen.findByText(/^Noch keine Abschnitte\./);
    expect(await stored()).toEqual([]);
    expect(screen.getByText("Alle Abschnitte entfernt.")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Abschnitte" }));
  });

  test("changes nothing after “Abbrechen” and returns the focus to the menu", async () => {
    await open({ start: 0, title: "Anfang" }, { start: 10 });
    await removeAll("Abbrechen");
    const button = await menuButton();
    await waitFor(() => expect(document.activeElement).toBe(button));
    expect(await stored()).toEqual([{ start: 0, title: "Anfang" }, { start: 10 }]);
    expect(screen.queryByText("Alle Abschnitte entfernt.")).toBeNull();
  });

  test("a full disk keeps the sections and says what to do", async () => {
    await open({ start: 0 }, { start: 10 });
    fillDisk("stories");
    await removeAll("Entfernen");
    await screen.findByRole("button", {
      name: "Aktionen für alle Abschnitte",
      description: notStored,
    });
    expect(shown()).toEqual(["1 0:00,00", "2 0:10,00"]);
  });
});

describe("the example", () => {
  const original = exampleStory.title;

  test("can be renamed, and the list still says that it's the example", async () => {
    await visit("/editor");
    expect((await storyTitle()).value).toBe(original);
    await rename("Unser Klima");
    await waitFor(async () => expect(await openStoryTitle()).toBe("Unser Klima (Beispiel)"));
  });

  test("can lose all its sections and is still empty on the next visit", async () => {
    await visit("/editor");
    await removeAll("Entfernen");
    await screen.findByText(/^Noch keine Abschnitte\./);
    cleanup();
    await visit("/editor");
    await screen.findByText(/^Noch keine Abschnitte\./);
    expect(rows()).toEqual([]);
  });

  test("a reset asks first and brings back the title and all sections", async () => {
    await visit("/editor");
    await rename("Unser Klima");
    await removeAll("Entfernen");
    await screen.findByText(/^Noch keine Abschnitte\./);
    await reset();
    await screen.findByText("Beispiel zurückgesetzt.");
    await waitFor(async () => expect(await openStoryTitle()).toBe(`${original} (Beispiel)`));
    expect((await storyTitle()).value).toBe(original);
    expect(rows()).toHaveLength(exampleStory.sections.length);
    const button = await resetButton();
    await waitFor(() => expect(document.activeElement).toBe(button));
  });

  test("a reset without any changes still asks, drops rejected text and says so", async () => {
    await visit("/editor");
    type(await storyTitle(), "");
    fireEvent.blur(await storyTitle());
    await screen.findByText("Geben Sie einen Titel ein.");
    await reset();
    await screen.findByText("Beispiel zurückgesetzt.");
    await waitFor(async () => expect((await storyTitle()).value).toBe(original));
    expect(screen.queryByText("Geben Sie einen Titel ein.")).toBeNull();
    expect(rows()).toHaveLength(exampleStory.sections.length);
  });

  test.each([
    ["this tab", reset],
    ["another tab", resetExample],
  ] as const)(
    "a reset in %s drops rejected text, also a time that would fit again afterwards",
    async (_, restore) => {
      await visit("/editor");
      await loaded();
      // Moving section 3 to 2.9 rules out 2.7 for section 2 until the reset.
      type(timeOf(3), "2,90");
      fireEvent.blur(timeOf(3));
      await waitFor(() => expect(timeOf(3).value).toBe("0:02,90"));
      type(timeOf(2), "2,70");
      fireEvent.blur(timeOf(2));
      await screen.findByText(/^Die Zeit muss/);
      type(await storyTitle(), "");
      fireEvent.blur(await storyTitle());
      await screen.findByText("Geben Sie einen Titel ein.");
      await restore();
      await waitFor(() => expect(timeOf(3).value).toBe("0:03,30"));
      expect(timeOf(2).value).toBe("0:02,37");
      expect((await storyTitle()).value).toBe(original);
      expect(screen.queryByText("Geben Sie einen Titel ein.")).toBeNull();
      expect((await stored())[1]).toEqual({ start: 2.37 });
    },
  );

  test("a reset discards text still in the fields without saving it over the originals", async () => {
    await visit("/editor");
    await loaded();
    await rename("Unser Klima");
    await waitFor(async () => expect(await openStoryTitle()).toBe("Unser Klima (Beispiel)"));
    type(await storyTitle(), "Entwurf");
    type(titleOf(2), "Entwurf");
    type(timeOf(3), "12");
    const playerVideo = video();
    playerVideo.currentTime = 8;
    await reset();
    await waitFor(async () => expect(await openStoryTitle()).toBe(`${original} (Beispiel)`));
    expect(video()).toBe(playerVideo);
    expect(video().currentTime).toBe(8);
    expect((await savedLibrary()).active.title).toBe(original);
    expect((await storyTitle()).value).toBe(original);
    expect(titleOf(2).value).toBe("");
    expect(timeOf(3).value).toBe("0:03,30");
  });

  test("a full disk keeps the changes and says what to do", async () => {
    await visit("/editor");
    await rename("Unser Klima");
    type(await storyTitle(), "");
    fireEvent.blur(await storyTitle());
    await screen.findByText("Geben Sie einen Titel ein.");
    fillDisk("settings");
    await reset();
    await screen.findByRole("button", { name: "Beispiel zurücksetzen", description: notStored });
    expect((await storyTitle()).value).toBe("");
    expect(screen.getByText("Geben Sie einen Titel ein.")).toBeTruthy();
    expect((await savedLibrary()).active.title).toBe("Unser Klima");
  });
});
